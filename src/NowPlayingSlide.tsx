import { type NowPlayingData, SongProgressBar } from './NowPlaying'
import { formatSongTime, useSongProgress } from './useSongProgress'

// The song from the sidebar card, full screen, once a round while something
// plays on the guild room's Spotify. App leaves it out of the rotation when
// nothing plays.
const NowPlayingSlide = ({
	data,
}: {
	data: NowPlayingData
	rotation?: number
	rotationInterval?: number
}) => {
	const progressMs = useSongProgress(data)
	const cover = data.imageLarge ?? data.image

	return (
		<div className="flex h-full items-center gap-12 px-12 py-8">
			{/* A third of the width, so the song's name gets the room */}
			{cover ? (
				<img
					src={cover}
					alt=""
					className="w-[34%] aspect-square object-cover rounded-2xl shadow-xl shrink-0"
				/>
			) : (
				<span className="emoji text-[16rem] shrink-0">🎵</span>
			)}
			<div className="min-w-0 flex-1 flex flex-col gap-6">
				<p className="text-3xl font-semibold uppercase tracking-wider text-emerald-600">
					Nyt soi kiltahuoneella
				</p>
				<h1 className="text-7xl font-bold leading-tight line-clamp-3">
					{data.title}
				</h1>
				<p className="text-5xl leading-tight text-stone-700 line-clamp-2">
					{data.artists}
				</p>
				{data.album && data.album !== data.title && (
					<p className="text-3xl text-stone-500 line-clamp-1">{data.album}</p>
				)}
				<div className="mt-8">
					<SongProgressBar
						key={data.title}
						progressMs={progressMs}
						durationMs={data.durationMs}
						className="h-3"
					/>
					<div className="flex justify-between text-2xl text-stone-500 tabular-nums mt-3">
						<span>{formatSongTime(progressMs)}</span>
						<span>{formatSongTime(data.durationMs)}</span>
					</div>
				</div>
			</div>
		</div>
	)
}

export default NowPlayingSlide
