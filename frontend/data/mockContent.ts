// Mock fallback used only when NEXT_PUBLIC_API_URL is unset (static export
// without a backend). All real content comes from the backend feed endpoint.

export type Platform = 'post'

export interface Creator {
  name: string
  handle: string
  slug: string
  country: string
  avatarColor: string
}

export interface Content {
  id: string
  platform: Platform
  creator: Creator
  description: string
  body?: string
  postedAt?: string
  originalUrl: string
  views: string
  likes: string
  saves: string
  tips: number
  isPremium: boolean
  isLiked?: boolean
  isSaved?: boolean
}

export const mockContents: Content[] = [
  {
    id: 'post-1',
    platform: 'post',
    creator: { name: 'Nong Fah 🌸', handle: '@nongfah.th', slug: 'nongfah', country: 'TH', avatarColor: 'bg-orange-400' },
    description: '【陪讀書服務】每週一到五晚上 8–11 點，一起讀書不孤單 📚',
    body: '大家好！我是 Fah，目前在台北讀研究所。\n\n每週一到五晚上 8 點到 11 點開啟 Zoom 陪讀直播，已經陪了 200+ 位在台泰國學生一起準備考試～\n\n月訂閱費只需 $150。',
    postedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    originalUrl: '#',
    views: '1.2K', likes: '89', saves: '34', tips: 12,
    isPremium: false,
  },
  {
    id: 'post-2',
    platform: 'post',
    creator: { name: 'Linh Nguyễn 💬', handle: '@linh.voice', slug: 'linhvoice', country: 'VN', avatarColor: 'bg-red-400' },
    description: '【聲音陪伴】睡前 30 分鐘越南語聊天，讓你不再孤單 🌙',
    body: '一個人在台灣生活，有時候真的很想說說話。\n\n每晚 10:30–11:00，越南語或中文都可以。\n\n單次 30 分鐘 $200，月訂閱 $1,200（無限次）。',
    postedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    originalUrl: '#',
    views: '3.4K', likes: '267', saves: '120', tips: 45,
    isPremium: false,
  },
]

export const countryFlag: Record<string, string> = {
  TH: '🇹🇭', VN: '🇻🇳', ID: '🇮🇩', PH: '🇵🇭', MY: '🇲🇾', TW: '🇹🇼',
}

export const platformMeta: Record<Platform, { label: string; color: string; dot: string }> = {
  post: { label: 'AiQan', color: 'bg-blue-600 text-white', dot: 'bg-white' },
}
