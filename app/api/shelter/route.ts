import axios from 'axios'
import { NextResponse } from 'next/server'

export async function GET() {
    try {
        const API_KEY = process.env.SEOUL_API_KEY
        const url = `http://openapi.seoul.go.kr:8088/${API_KEY}/json/TbGtnHwcwP/1/1000/`

        const response = await axios.get(url)
        const rows = response.data.TbGtnHwcwP.row

        const shelterData = rows.map((item: any) => ({
            name: item.R_AREA_NM,           // 쉼터명
            address: item.R_DETL_ADD,       // 도로명 주소
            type1: item.FACILITY_TYPE1,     // 시설유형1 (공공시설/민간시설 등)
            type2: item.FACILITY_TYPE2,     // 시설유형2 (은행/경로당 등)
            capacity: item.USE_PRNB,        // 수용인원
            area: item.R_AREA_SQR,         // 면적
            lat: item.LAT,                  // 위도
            lng: item.LON,                  // 경도
        }))

        return NextResponse.json({ success: true, data: shelterData, total: rows.length })
    } catch (error) {
        return NextResponse.json({ success: false, error: String(error) })
    }
}