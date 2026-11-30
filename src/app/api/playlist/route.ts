import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const playlistId = searchParams.get("id");

  if (!playlistId) {
    return NextResponse.json(
      { error: "Playlist ID is required" },
      { status: 400 }
    );
  }

  // Candidate IDs to try (handles common font confusion between 'l' and 'I')
  const candidates = [playlistId];
  if (playlistId.includes("l")) {
    candidates.push(playlistId.replace(/l/g, "I"));
  }
  if (playlistId.includes("I")) {
    candidates.push(playlistId.replace(/I/g, "l"));
  }
  const uniqueCandidates = [...new Set(candidates)];

  for (const candidateId of uniqueCandidates) {
    try {
      const data = await fetchFromYouTubeDirect(candidateId);
      if (data && data.videos.length > 0) {
        return NextResponse.json({ ...data, playlistId: candidateId });
      }
    } catch {
      // Continue to next candidate or fallback
    }
  }

  // Fallback to Invidious instances on server
  try {
    const invidiousData = await fetchFromInvidious(playlistId);
    if (invidiousData && invidiousData.videos.length > 0) {
      return NextResponse.json({ ...invidiousData, playlistId });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch playlist";
    return NextResponse.json({ error: message }, { status: 404 });
  }

  return NextResponse.json(
    {
      error:
        "Playlist not found. Please verify the link. Note: Capital 'I' and lowercase 'l' can look identical in URLs.",
    },
    { status: 404 }
  );
}

async function fetchFromYouTubeDirect(playlistId: string) {
  const url = `https://www.youtube.com/playlist?list=${playlistId}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
    },
    next: { revalidate: 3600 }, // Cache on edge for 1 hr
  });

  if (!res.ok) {
    throw new Error(`YouTube responded with status ${res.status}`);
  }

  const html = await res.text();
  const idx = html.indexOf("ytInitialData = ");
  if (idx === -1) {
    throw new Error("Could not parse YouTube initial data");
  }

  const start = idx + "ytInitialData = ".length;
  const end = html.indexOf(";</script>", start);
  const jsonStr = html.substring(start, end !== -1 ? end : start + 1000000);
  const json = JSON.parse(jsonStr);

  // Check for YouTube alerts (e.g. playlist does not exist)
  const alerts = json?.alerts;
  if (alerts && alerts.length > 0) {
    const alertText =
      alerts[0]?.alertRenderer?.text?.runs?.[0]?.text ||
      alerts[0]?.alertRenderer?.text?.simpleText;
    if (alertText && alertText.toLowerCase().includes("does not exist")) {
      throw new Error("The playlist does not exist.");
    }
  }

  // Extract Title
  const title =
    json?.metadata?.playlistMetadataRenderer?.title ||
    json?.header?.playlistHeaderRenderer?.title?.runs?.[0]?.text ||
    json?.header?.playlistHeaderRenderer?.title?.simpleText ||
    "Untitled Playlist";

  // Extract Channel
  const channelTitle =
    json?.header?.playlistHeaderRenderer?.ownerText?.runs?.[0]?.text ||
    json?.metadata?.playlistMetadataRenderer?.author ||
    "Unknown Channel";

  // Extract Videos
  interface RawVideo {
    id: string;
    title: string;
    thumbnail: string;
    duration: string;
    durationSeconds: number;
    position: number;
    completed: boolean;
  }
  const videos: RawVideo[] = [];

  // Structure A: Modern lockupViewModel (YouTube 2024+)
  const sectionContents =
    json?.contents?.twoColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
      ?.content?.sectionListRenderer?.contents;

  if (sectionContents) {
    for (const sec of sectionContents) {
      const items = sec?.itemSectionRenderer?.contents;
      if (Array.isArray(items)) {
        for (const item of items) {
          if (item?.lockupViewModel) {
            const lvm = item.lockupViewModel;
            const id = lvm.contentId;
            const vTitle =
              lvm.metadata?.lockupMetadataViewModel?.title?.content ||
              "Untitled Video";
            const badges =
              lvm.contentImage?.thumbnailViewModel?.overlays?.[0]
                ?.thumbnailBottomOverlayViewModel?.badges;
            const duration =
              badges?.[0]?.thumbnailBadgeViewModel?.text || "0:00";
            const thumbnail =
              lvm.contentImage?.thumbnailViewModel?.image?.sources?.[0]?.url ||
              `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

            if (id && id !== "undefined") {
              videos.push({
                id,
                title: vTitle,
                thumbnail,
                duration,
                durationSeconds: parseDurationToSeconds(duration),
                position: videos.length + 1,
                completed: false,
              });
            }
          }
        }
      }
    }
  }

  // Structure B: Classic playlistVideoListRenderer
  if (videos.length === 0) {
    const listContents =
      json?.contents?.twoColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer
        ?.contents?.[0]?.playlistVideoListRenderer?.contents;

    if (Array.isArray(listContents)) {
      for (const item of listContents) {
        const pvr = item?.playlistVideoRenderer;
        if (pvr && pvr.videoId) {
          const duration = pvr.lengthText?.simpleText || "0:00";
          videos.push({
            id: pvr.videoId,
            title: pvr.title?.runs?.[0]?.text || "Untitled Video",
            thumbnail:
              pvr.thumbnail?.thumbnails?.[0]?.url ||
              `https://i.ytimg.com/vi/${pvr.videoId}/mqdefault.jpg`,
            duration,
            durationSeconds: parseInt(pvr.lengthSeconds || "0", 10),
            position: videos.length + 1,
            completed: false,
          });
        }
      }
    }
  }

  const thumbnail =
    videos.length > 0
      ? `https://i.ytimg.com/vi/${videos[0].id}/mqdefault.jpg`
      : "";

  return {
    title,
    channelTitle,
    thumbnail,
    videos,
  };
}

async function fetchFromInvidious(playlistId: string) {
  const instances = [
    "https://inv.nadeko.net",
    "https://invidious.fdn.fr",
    "https://vid.puffyan.us",
  ];

  for (const instance of instances) {
    try {
      const res = await fetch(
        `${instance}/api/v1/playlists/${playlistId}?fields=title,author,videos`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (!res.ok) continue;

      const data = await res.json();
      const videos = (data.videos || []).map(
        (v: { videoId: string; title: string; lengthSeconds: number }, i: number) => ({
          id: v.videoId,
          title: v.title,
          thumbnail: `https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`,
          duration: formatDuration(v.lengthSeconds || 0),
          durationSeconds: v.lengthSeconds || 0,
          position: i + 1,
          completed: false,
        })
      );

      return {
        title: data.title || "Unknown Playlist",
        channelTitle: data.author || "Unknown Channel",
        thumbnail:
          videos.length > 0
            ? `https://i.ytimg.com/vi/${videos[0].id}/mqdefault.jpg`
            : "",
        videos,
      };
    } catch {
      continue;
    }
  }

  throw new Error("Could not load playlist from instances");
}

function parseDurationToSeconds(duration: string): number {
  if (!duration) return 0;
  const parts = duration.split(":").map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}
