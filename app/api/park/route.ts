import axios from 'axios'
import { NextResponse } from 'next/server'

export async function GET() {
    try {
        const API_KEY = process.env.SEOUL_API_KEY
        const url = `http://openapi.seoul.go.kr:8088/${API_KEY}/json/SearchParkInfoService/1/25/`

        const response = await axios.get(url)
        const rows = response.data.SearchParkInfoService.row

        const parkData = rows.map((item: any) => ({
            name: item.PARK_NM,        // 공원명
            description: item.PARK_OTLN, // 공원 설명
            district: item.RGN,        // 구
            address: item.PARK_ADDR,   // 주소
            lat: item.YCRD,            // 위도
            lng: item.XCRD,            // 경도
            phone: item.TELNO,         // 전화번호
            url: item.URL,             // 공원 홈페이지
        }))

        return NextResponse.json({ success: true, data: parkData })
    } catch (error) {
        return NextResponse.json({ success: false, error: String(error) })
    }
}