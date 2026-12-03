import { useEffect, useState } from 'react'
import type { NowPlayingData } from './NowPlaying'

// Where the song is now, in ms. The API is polled every 10 s, so between polls
// this counts on from the last answer once a second, so the bar and the time
// move smoothly instead of jumping.
export const useSongProgress = (data: NowPlayingData | null) => {
	const [receivedAt, setReceivedAt] = useState(() => Date.now())
	const [now, setNow] = useState(() => Date.now())

	// biome-ignore lint/correctness/useExhaustiveDependencies: every poll brings a new object, and the count starts again from it
	useEffect(() => {
		const time = Date.now()
		setReceivedAt(time)
		setNow(time)
	}, [data])

	useEffect(() => {
		if (!data) {
			return
		}
		const interval = setInterval(() => setNow(Date.now()), 1000)
		return () => clearInterval(interval)
	}, [data])

	if (!data) {
		return 0
	}
	return Math.min(data.durationMs, data.progressMs + (now - receivedAt))
}

// 3:07, or 1:02:45 for a long podcast episode
export const formatSongTime = (ms: number) => {
	const total = Math.max(0, Math.floor(ms / 1000))
	const hours = Math.floor(total / 3600)
	const minutes = Math.floor((total % 3600) / 60)
	const seconds = String(total % 60).padStart(2, '0')
	return hours > 0
		? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
		: `${minutes}:${seconds}`
}
