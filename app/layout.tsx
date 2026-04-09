import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '서울 기후 안전 지도',
  description: '오늘의 대기질을 분석해 가장 안전한 쉼터를 추천해드려요',
}

export default function RootLayout({
                                     children,
                                   }: {
  children: React.ReactNode
}) {
  return (
      <html lang="ko">
      <head>
        <script
            type="text/javascript"
            src={`//dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.NEXT_PUBLIC_KAKAO_MAP_KEY}&libraries=services`}
        />
      </head>
      <body>{children}</body>
      </html>
  )
}