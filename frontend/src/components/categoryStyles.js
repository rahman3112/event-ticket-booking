import { MaskIcon, MicIcon, MusicIcon, TrophyIcon } from './icons'

export const categoryStyles = {
  concert: { gradient: 'from-fuchsia-500 via-pink-500 to-rose-500', badge: 'bg-pink-100 text-pink-700', Icon: MusicIcon },
  conference: { gradient: 'from-indigo-500 via-blue-500 to-sky-500', badge: 'bg-indigo-100 text-indigo-700', Icon: MicIcon },
  sports: { gradient: 'from-emerald-500 via-teal-500 to-cyan-500', badge: 'bg-emerald-100 text-emerald-700', Icon: TrophyIcon },
  theatre: { gradient: 'from-amber-500 via-orange-500 to-red-500', badge: 'bg-amber-100 text-amber-800', Icon: MaskIcon },
}

export const styleFor = (category) => categoryStyles[category] ?? categoryStyles.conference
