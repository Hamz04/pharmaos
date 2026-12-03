import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { MODULES, type Lang, type ModuleId } from "./content";
import { STRINGS } from "./strings";

const FIELDS = actionFields<typeof Actions>();
type Video = ApiResponse<typeof api, "listVideos">["videos"][number];

type Embed =
  | { kind: "youtube"; src: string }
  | { kind: "vimeo"; src: string }
  | { kind: "file"; src: string }
  | { kind: "link" };

/** Derive a playable embed from the link the owner pasted. */
export function embedFor(url: string): Embed {
  const yt = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/,
  );
  if (yt?.[1]) {
    return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${yt[1]}` };
  }
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm?.[1]) {
    return { kind: "vimeo", src: `https://player.vimeo.com/video/${vm[1]}` };
  }
  if (/\.(mp4|webm|mov)([?#].*)?$/i.test(url)) {
    return { kind: "file", src: url };
  }
  return { kind: "link" };
}

function moduleTitle(id: string | null, lang: Lang, generalLabel: string): string {
  if (!id) return generalLabel;
  return MODULES.find((m) => m.id === id)?.title[lang] ?? id;
}

function VideoCard({
  video,
  lang,
  isOwner,
  onDelete,
  deleting,
}: {
  video: Video;
  lang: Lang;
  isOwner: boolean;
  onDelete: (id: number) => void;
  deleting: boolean;
}) {
  const t = STRINGS[lang];
  const [playing, setPlaying] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const embed = embedFor(video.url);

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
      <div className="relative aspect-video bg-[var(--surface-alt)]">
        {playing && embed.kind !== "link" ? (
          embed.kind === "file" ? (
            <video src={embed.src} controls autoPlay className="h-full w-full" />
          ) : (
            <iframe
              src={embed.src}
              title={video.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )
        ) : (
          <button
            type="button"
            onClick={() => (embed.kind === "link" ? window.open(video.url, "_blank", "noopener") : setPlaying(true))}
            className="flex h-full w-full flex-col items-center justify-center gap-2"
            aria-label={`${t.watch} : ${video.title}`}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-md">
              <svg viewBox="0 0 24 24" className="ml-1 h-6 w-6" fill="currentColor" aria-hidden>
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span className="text-sm font-semibold text-[var(--accent-strong)]">
              {embed.kind === "link" ? t.openVideo : t.watch}
            </span>
          </button>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-bold text-[var(--text)]">{video.title}</h4>
          <span className="flex shrink-0 flex-col items-end gap-1">
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent-strong)]">
              {moduleTitle(video.moduleId, lang, t.general)}
            </span>
            {video.isSample && (
              <span className="rounded-full bg-[var(--warn-soft)] px-2.5 py-1 text-xs font-bold text-[var(--warn)]">
                ★ {t.sampleBadge}
              </span>
            )}
          </span>
        </div>
        {video.description && (
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{video.description}</p>
        )}
        <p className="mt-2 text-xs text-[var(--dim)]">
          {t.addedBy} {video.addedByName} ·{" "}
          {new Date(video.createdAt).toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </p>
        {isOwner &&
          (!confirming ? (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="mt-2 text-sm font-semibold text-[var(--danger)]"
            >
              {t.deleteVideo}
            </button>
          ) : (
            <span className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-[var(--text)]">{t.confirmDeleteVideo}</span>
              <button
                type="button"
                disabled={deleting}
                onClick={() => onDelete(video.id)}
                className="rounded-lg bg-[var(--danger)] px-3 py-1.5 font-bold text-white disabled:opacity-60"
              >
                {t.deleteVideo}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 font-semibold text-[var(--text)]"
              >
                {t.cancel}
              </button>
            </span>
          ))}
      </div>
    </article>
  );
}

export function VideoLibrary({
  token,
  lang,
  isOwner,
}: {
  token: string;
  lang: Lang;
  isOwner: boolean;
}) {
  const t = STRINGS[lang];
  const queryClient = useQueryClient();
  const videos = useQuery({
    queryKey: ["videos", token],
    queryFn: () => api.listVideos({ token }),
  });

  const [filter, setFilter] = useState<string>("all");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [moduleId, setModuleId] = useState<ModuleId | "">("");
  const [formError, setFormError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const addVideo = useMutation({
    mutationFn: async () =>
      await api.addVideo({
        token,
        title,
        description,
        url,
        moduleId: moduleId === "" ? null : moduleId,
      }),
    onSuccess: () => {
      setTitle("");
      setDescription("");
      setUrl("");
      setModuleId("");
      setAdded(true);
      void queryClient.invalidateQueries({ queryKey: ["videos", token] });
    },
    onError: (err) => setFormError(err.message),
  });

  const deleteVideo = useMutation({
    mutationFn: async (videoId: number) => await api.deleteVideo({ token, videoId }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["videos", token] }),
  });

  function submitAdd(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setAdded(false);
    if (!title.trim() || !url.trim()) {
      setFormError(t.fillAll);
      return;
    }
    if (!url.trim().startsWith("https://")) {
      setFormError(t.videoUrlLabel);
      return;
    }
    addVideo.mutate();
  }

  const all = videos.data?.videos ?? [];
  const hasSamples = all.some((v) => v.isSample);
  const shown =
    filter === "all"
      ? all
      : filter === "general"
        ? all.filter((v) => v.moduleId === null)
        : all.filter((v) => v.moduleId === filter);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">{t.videosTitle}</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.videosSub}</p>
        {hasSamples && (
          <p className="mt-2 rounded-xl bg-[var(--warn-soft)] px-4 py-2.5 text-sm text-[var(--text)]">
            ★ {t.samplesNote}
          </p>
        )}
      </div>

      {isOwner && (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
          <h3 className="font-bold text-[var(--text)]">{t.addVideo}</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">{t.addVideoSub}</p>
          <form onSubmit={submitAdd} className="mt-3 grid gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--text)]" htmlFor="vid-title">
                {t.videoTitleLabel}
              </label>
              <input
                id="vid-title"
                {...FIELDS.addVideo.title}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text)]" htmlFor="vid-url">
                {t.videoUrlLabel}
              </label>
              <input
                id="vid-url"
                {...FIELDS.addVideo.url}
                type="url"
                inputMode="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-[var(--text)]" htmlFor="vid-module">
                  {t.videoModuleLabel}
                </label>
                <select
                  id="vid-module"
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value as ModuleId | "")}
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
                >
                  <option value="">{t.noModule}</option>
                  {MODULES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title[lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text)]" htmlFor="vid-desc">
                  {t.videoDescLabel}
                </label>
                <input
                  id="vid-desc"
                  {...FIELDS.addVideo.description}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
                />
              </div>
            </div>
            {formError && (
              <p role="alert" className="rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
                {formError}
              </p>
            )}
            {added && (
              <p role="status" className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-sm font-semibold text-[var(--accent-strong)]">
                ✓ {t.videoAdded}
              </p>
            )}
            <button
              type="submit"
              disabled={addVideo.isPending}
              className="rounded-xl bg-[var(--accent)] px-5 py-2.5 font-bold text-white disabled:opacity-60 sm:justify-self-start"
            >
              {addVideo.isPending ? t.saving : t.addVideo}
            </button>
          </form>
        </section>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label={t.videosTitle}>
        <button
          type="button"
          onClick={() => setFilter("all")}
          aria-pressed={filter === "all"}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
            filter === "all" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--text)]"
          }`}
        >
          {t.allModulesFilter}
        </button>
        {MODULES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setFilter(m.id)}
            aria-pressed={filter === m.id}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
              filter === m.id ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--text)]"
            }`}
          >
            {m.title[lang]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFilter("general")}
          aria-pressed={filter === "general"}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
            filter === "general" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--text)]"
          }`}
        >
          {t.general}
        </button>
      </div>

      {videos.isPending ? (
        <p className="text-sm text-[var(--dim)]">{t.loading}</p>
      ) : videos.isError ? (
        <div role="alert" className="rounded-2xl bg-[var(--danger-soft)] px-5 py-4">
          <p className="text-sm text-[var(--danger)]">{t.loadError}</p>
          <button
            type="button"
            onClick={() => void videos.refetch()}
            className="mt-2 rounded-lg bg-[var(--danger)] px-4 py-2 text-sm font-bold text-white"
          >
            {t.retry}
          </button>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-6 text-sm text-[var(--dim)]">
          {all.length === 0 ? (isOwner ? t.noVideosOwner : t.noVideosAssistant) : t.noVideos}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {shown.map((v) => (
            <VideoCard
              key={v.id}
              video={v}
              lang={lang}
              isOwner={isOwner}
              onDelete={(id) => deleteVideo.mutate(id)}
              deleting={deleteVideo.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}
