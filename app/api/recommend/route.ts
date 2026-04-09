import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: Request) {
    try {
        const { airData, parks, shelters, userInput } = await request.json()

        const validAir = airData.filter((a: any) => a.index > 0)
        const avgPM25 = validAir.length > 0
            ? Math.round(validAir.reduce((sum: number, a: any) => sum + a.pm25, 0) / validAir.length)
            : 0
        const avgPM10 = validAir.length > 0
            ? Math.round(validAir.reduce((sum: number, a: any) => sum + a.pm10, 0) / validAir.length)
            : 0
        const sorted = [...validAir].sort((a: any, b: any) => b.index - a.index)
        const worstDistrict = sorted[0]
        const bestDistrict = sorted[sorted.length - 1]

        // 대기질 좋은 구 TOP3
        const bestDistricts = sorted.slice(-3).map((a: any) => a.district)

        // 대기질 좋은 구의 공원만 필터링
        const recommendedParks = parks
            .filter((p: any) => bestDistricts.includes(p.district))
            .slice(0, 3)

        // 쉼터 유형별 집계
        const shelterTypes = shelters.reduce((acc: any, s: any) => {
            acc[s.type2] = (acc[s.type2] || 0) + 1
            return acc
        }, {})
        const topTypes = Object.entries(shelterTypes)
            .sort((a: any, b: any) => (b[1] as number) - (a[1] as number))
            .slice(0, 3)
            .map(([type, count]) => `${type}(${count}개)`)
            .join(', ')

        // 추천 쉼터 - 수용인원 많은 순
        const recommendedShelters = [...shelters]
            .sort((a: any, b: any) => b.capacity - a.capacity)
            .slice(0, 3)

        const prompt = `
당신은 서울시 기후 안전 도우미입니다. 반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트는 절대 포함하지 마세요.

[오늘 서울 대기질 현황]
- 초미세먼지(PM2.5) 평균: ${avgPM25}㎍/㎥
- 미세먼지(PM10) 평균: ${avgPM10}㎍/㎥
- 가장 나쁜 구: ${worstDistrict?.district} (지수 ${worstDistrict?.index})
- 가장 좋은 구: ${bestDistrict?.district} (지수 ${bestDistrict?.index})
- 대기질 좋은 구 TOP3: ${bestDistricts.join(', ')}

[무더위쉼터 현황]
총 ${shelters.length}개 운영 중, 주요 유형: ${topTypes}

[사용자 상황]
${userInput}

아래 JSON 형식으로만 응답하세요:
{
  "summary": "대기질 한줄 요약 (좋음/보통/나쁨)",
  "goOut": true or false,
  "goOutReason": "외출 추천/비추천 이유 1문장",
  "recommendation": "친근한 말투로 전체 추천 내용 3-4문장",
  "placeType": "공원" or "실내쉼터" or "둘다",
  "tip": "오늘의 건강 팁 1문장"
}
    `

        const completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 500,
            response_format: { type: 'json_object' },
        })

        const aiResult = JSON.parse(completion.choices[0].message.content || '{}')

        return NextResponse.json({
            success: true,
            aiResult,
            summary: {
                avgPM25,
                avgPM10,
                worstDistrict: worstDistrict?.district,
                bestDistrict: bestDistrict?.district,
                bestDistricts,
                totalShelters: shelters.length,
            },
            recommendedParks,
            recommendedShelters,
        })
    } catch (error) {
        return NextResponse.json({ success: false, error: String(error) }, { status: 500 })
    }
}