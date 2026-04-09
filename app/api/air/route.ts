import axios from 'axios'
import { NextResponse } from 'next/server'

export async function GET() {
    try {
        const API_KEY = process.env.SEOUL_API_KEY
        const url = `http://openapi.seoul.go.kr:8088/${API_KEY}/json/RealtimeCityAir/1/25/`

        const response = await axios.get(url)
        const rows = response.data.RealtimeCityAir.row

        const airData = rows.map((item: any) => ({
            district: item.MSRSTN_NM,   // 측정소 (구 이름)
            area: item.SAREA_NM,        // 권역 (도심권, 동북권 등)
            pm10: item.PM,              // 미세먼지
            pm25: item.FPM,             // 초미세먼지
            o3: item.OZON,              // 오존
            grade: item.CAI_GRD,        // 통합대기 등급 (좋음/보통/나쁨)
            index: item.CAI_IDX,        // 통합대기 지수
            time: item.MSRMT_DT,        // 측정시간
        }))

        return NextResponse.json({ success: true, data: airData })
    } catch (error) {
        return NextResponse.json({ success: false, error: '대기질 데이터 오류' }, { status: 500 })
    }
}