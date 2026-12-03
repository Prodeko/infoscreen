import { formatSongTime, useSongProgress } from './useSongProgress'

// What the guild room's Spotify is playing, from /api/spotify-now-playing
// (server/spotify.ts). The card is in the sidebar only while something plays;
// App polls it so the departures can make room for the card. The same data
// fills the full-screen slide (NowPlayingSlide.tsx) once a round.

// Same shape as NowPlaying in server/spotify.ts
export type NowPlayingData = {
	title: string
	artists: string
	album: string
	image: string | null
	imageLarge: string | null
	progressMs: number
	durationMs: number
	upNext: UpNextData[]
}

export type UpNextData = {
	title: string
	artists: string
	image: string | null
}

export const loadNowPlaying = async (): Promise<NowPlayingData | null> => {
	const response = await fetch('/api/spotify-now-playing')
	// 204: nothing playing, or Spotify not set up on this machine
	if (response.status === 204) {
		return null
	}
	if (!response.ok) {
		throw new Error(`Spotify request failed with status ${response.status}`)
	}
	return (await response.json()) as NowPlayingData
}

// The bar under the song, shared with the slide. It moves once a second, and
// the linear transition fills in between so it glides rather than ticks.
export const SongProgressBar = ({
	progressMs,
	durationMs,
	className = 'h-1',
}: {
	progressMs: number
	durationMs: number
	className?: string
}) => {
	const fraction = durationMs > 0 ? Math.min(1, progressMs / durationMs) : 0
	return (
		<div className={`bg-stone-200 rounded-full overflow-hidden ${className}`}>
			<div
				className="h-full bg-emerald-500 rounded-full transition-[width] duration-1000 ease-linear"
				style={{ width: `${fraction * 100}%` }}
			/>
		</div>
	)
}

const NowPlaying = ({ data }: { data: NowPlayingData | null }) => {
	const progressMs = useSongProgress(data)

	if (!data) {
		return null
	}

	return (
		<div className="bg-white rounded-lg shadow-md p-3 text-left">
			<div className="flex gap-2 items-center">
				{data.image ? (
					<img src={data.image} alt="" className="w-12 h-12 rounded shrink-0" />
				) : (
					<span className="emoji text-3xl">🎵</span>
				)}
				<div className="min-w-0">
					<p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
						Nyt soi
					</p>
					<p className="text-sm leading-tight text-stone-600 line-clamp-2">
						{data.artists}
					</p>
				</div>
			</div>
			<p className="font-semibold leading-tight line-clamp-2 mt-2">
				{data.title}
			</p>
			{/* A new song starts its bar from empty instead of sliding back */}
			<SongProgressBar
				key={data.title}
				progressMs={progressMs}
				durationMs={data.durationMs}
				className="h-1 mt-2"
			/>
			<div className="flex justify-between text-xs text-stone-500 tabular-nums mt-1">
				<span>{formatSongTime(progressMs)}</span>
				<span>{formatSongTime(data.durationMs)}</span>
			</div>
			{/* Two fit the sidebar; the slide shows more */}
			{data.upNext.length > 0 && (
				<div className="border-t border-stone-200 mt-2 pt-2">
					<p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
						Seuraavaksi
					</p>
					{data.upNext.slice(0, 2).map((song, index) => (
						<p
							// biome-ignore lint/suspicious/noArrayIndexKey: the same song can be queued twice
							key={index}
							className="text-sm leading-tight truncate mt-1"
						>
							{song.title}
							<span className="text-stone-500"> · {song.artists}</span>
						</p>
					))}
				</div>
			)}
		</div>
	)
}

export default NowPlaying
