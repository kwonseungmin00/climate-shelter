'use client'

import { useEffect, useState, useRef } from 'react'
import dynamic from 'next/dynamic'

const Map = dynamic(() => import('./components/Map'), { ssr: false })


interface Message {
  role: 'user' | 'ai'
  content?: string
  aiResult?: any
  summary?: any
  recommendedParks?: any[]
  recommendedShelters?: any[]
}

const QUICK_INPUTS = [
  '👴 노인과 함께예요',
  '👶 어린이 동반이에요',
  '🚶 혼자 외출해요',
  '🤰 임산부예요',
  '😷 호흡기 질환 있어요',
]

const getGradeColor = (grade: string) => {
  if (grade === '좋음') return '#2ecc71'
  if (grade === '보통') return '#f39c12'
  if (grade === '나쁨') return '#e74c3c'
  return '#95a5a6'
}

const getGradeBg = (grade: string) => {
  if (grade === '좋음') return '#f0fff4'
  if (grade === '보통') return '#fffbf0'
  if (grade === '나쁨') return '#fff5f5'
  return '#f8f9fa'
}

export default function Home() {
  const [airData, setAirData] = useState<any[]>([])
  const [parks, setParks] = useState<any[]>([])
  const [shelters, setShelters] = useState<any[]>([])
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'ai',
      content: '안녕하세요! 👋\n저는 서울 기후 안전 도우미예요.\n실시간 대기질을 분석해서 오늘 가장 안전한 공원과 쉼터를 추천해드려요!\n\n아래 버튼을 눌러 상황을 알려주세요 😊',
    }
  ])
  const [userInput, setUserInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [dataLoading, setDataLoading] = useState(true)
  const [highlightParks, setHighlightParks] = useState<any[]>([])
  const [highlightShelters, setHighlightShelters] = useState<any[]>([])
  const chatBoxRef = useRef<HTMLDivElement>(null)

  const [showParks, setShowParks] = useState(true)
  const [showShelters, setShowShelters] = useState(true)
  const [showHighlight, setShowHighlight] = useState(true)
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [airRes, parkRes, shelterRes] = await Promise.all([
          fetch('/api/air'),
          fetch('/api/park'),
          fetch('/api/shelter'),
        ])
        const [airJson, parkJson, shelterJson] = await Promise.all([
          airRes.json(),
          parkRes.json(),
          shelterRes.json(),
        ])
        setAirData(airJson.data || [])
        setParks(parkJson.data || [])
        setShelters(shelterJson.data || [])
      } catch (e) {
        console.error(e)
      } finally {
        setDataLoading(false)
      }
    }
    fetchAll()
  }, [])

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight
    }
  }, [messages, loading])

  const handleSend = async (input?: string) => {
    const text = input?.replace(/^[^\s]+\s/, '') || userInput
    if (!text.trim() || loading) return

    setMessages(prev => [...prev, {role: 'user', content: text}])
    setUserInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({airData, parks, shelters, userInput: text}),
      })
      const data = await res.json()

      setMessages(prev => [...prev, {
        role: 'ai',
        aiResult: data.aiResult,
        summary: data.summary,
        recommendedParks: data.recommendedParks,
        recommendedShelters: data.recommendedShelters,
      }])

      // 지도에 추천 장소 하이라이트
      if (data.recommendedParks) setHighlightParks(data.recommendedParks)
      if (data.recommendedShelters) setHighlightShelters(data.recommendedShelters)

    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'ai',
        content: '죄송해요, 오류가 발생했어요. 다시 시도해주세요.'
      }])
    } finally {
      setLoading(false)
    }
  }

  const validAir = airData.filter(a => a.index > 0)
  const avgPM25 = validAir.length > 0
      ? Math.round(validAir.reduce((sum, a) => sum + a.pm25, 0) / validAir.length)
      : null

  return (
      <div style={{
        height: '100vh', display: 'flex', flexDirection: 'column',
        fontFamily: 'sans-serif', background: '#f0f4f8'
      }}>

        {/* 헤더 */}
        <div style={{
          background: 'white', borderBottom: '1px solid #e9ecef',
          padding: '12px 24px', display: 'flex',
          alignItems: 'center', justifyContent: 'space-between',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)', zIndex: 10, flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 28 }}>🌿</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 'bold', color: '#2c3e50' }}>
                서울 기후 안전 지도
              </div>
              <div style={{ fontSize: 11, color: '#adb5bd' }}>
                실시간 대기질 기반 맞춤 쉼터 추천
              </div>
            </div>
          </div>
          <div style={{
            background: avgPM25 && avgPM25 > 35 ? '#fff5f5' : '#f0fff4',
            border: `1px solid ${avgPM25 && avgPM25 > 35 ? '#ffc9c9' : '#b2f2bb'}`,
            borderRadius: 20, padding: '6px 16px', fontSize: 13,
            color: avgPM25 && avgPM25 > 35 ? '#e03131' : '#2f9e44', fontWeight: 'bold'
          }}>
            {dataLoading ? '로딩중...' : `PM2.5 ${avgPM25}㎍/㎥`}
          </div>
        </div>

        {/* 메인: 왼쪽 + 오른쪽 */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

          {/* 왼쪽: 대기질 전체 */}
          <div style={{
            width: 300, minWidth: 300, background: 'white',
            borderRight: '1px solid #e9ecef', padding: '16px',
            overflowY: 'auto', flexShrink: 0
          }}>
            <div style={{ fontSize: 13, fontWeight: 'bold', color: '#495057', marginBottom: 12 }}>
              📊 서울 실시간 대기질
            </div>
            {dataLoading ? (
                <div style={{ color: '#adb5bd', fontSize: 13 }}>불러오는 중...</div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {validAir.map((a, i) => (
                      <div key={i}
                           onClick={() => setSelectedDistrict(prev => prev === a.district ? null : a.district)}
                           style={{
                             background: selectedDistrict === a.district ? getGradeColor(a.grade) : getGradeBg(a.grade),
                             border: `2px solid ${getGradeColor(a.grade)}`,
                             borderRadius: 10, padding: '8px 4px', textAlign: 'center',
                             cursor: 'pointer', transition: 'all 0.2s'
                           }}>
                        <div style={{
                          fontSize: 11, fontWeight: 'bold',
                          color: selectedDistrict === a.district ? 'white' : '#2c3e50'
                        }}>{a.district}</div>
                        <div style={{
                          fontSize: 11, marginTop: 2, fontWeight: 'bold',
                          color: selectedDistrict === a.district ? 'white' : getGradeColor(a.grade)
                        }}>{a.grade}</div>
                        <div style={{
                          fontSize: 10, marginTop: 1,
                          color: selectedDistrict === a.district ? 'rgba(255,255,255,0.8)' : '#adb5bd'
                        }}>{a.pm25}㎍</div>
                      </div>
                  ))}
                </div>
            )}
            <div style={{ marginTop: 16, display: 'flex', gap: 12 }}>
              {[['좋음', '#2ecc71'], ['보통', '#f39c12'], ['나쁨', '#e74c3c']].map(([label, color]) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
                    <span style={{ color: '#868e96' }}>{label}</span>
                  </div>
              ))}
            </div>
          </div>

          {/* 오른쪽: 지도 위 + 챗봇 아래 */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* 오른쪽 위: 지도 */}
            <div style={{ height: '45%', position: 'relative', flexShrink: 0, borderBottom: '1px solid #e9ecef' }}>
              {dataLoading ? (
                  <div style={{
                    height: '100%', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    color: '#adb5bd', fontSize: 16
                  }}>🗺️ 지도 로딩중...</div>
              ) : (
                  <Map
                      parks={parks}
                      shelters={shelters}
                      highlightParks={highlightParks}
                      highlightShelters={highlightShelters}
                      showParks={showParks}
                      showShelters={showShelters}
                      showHighlight={showHighlight}
                      selectedDistrict={selectedDistrict}
                  />
              )}
              {/* 필터 버튼 */}
              <div style={{
                position: 'absolute', top: 12, left: 12, zIndex: 1000,
                display: 'flex', gap: 6
              }}>
                {[
                  { label: '🌳 공원', key: 'park', active: showParks, toggle: () => setShowParks(p => !p) },
                  { label: '🏠 쉼터', key: 'shelter', active: showShelters, toggle: () => setShowShelters(p => !p) },
                  { label: '⭐ AI추천', key: 'highlight', active: showHighlight, toggle: () => setShowHighlight(p => !p) },
                ].map(btn => (
                    <button key={btn.key} onClick={btn.toggle} style={{
                      padding: '5px 10px', borderRadius: 20, fontSize: 11,
                      border: 'none', cursor: 'pointer', fontWeight: 'bold',
                      background: btn.active ? '#339af0' : '#dee2e6',
                      color: btn.active ? 'white' : '#868e96',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>{btn.label}</button>
                ))}
                {selectedDistrict && (
                    <button onClick={() => setSelectedDistrict(null)} style={{
                      padding: '5px 10px', borderRadius: 20, fontSize: 11,
                      border: 'none', cursor: 'pointer', fontWeight: 'bold',
                      background: '#f03e3e', color: 'white',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>✕ {selectedDistrict}</button>
                )}
              </div>
            </div>

            {/* 오른쪽 아래: 챗봇 */}
            <div style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              background: 'white', overflow: 'hidden'
            }}>

              {/* 메시지 목록 */}
              <div ref={chatBoxRef} style={{
                flex: 1, overflowY: 'auto', padding: '12px 16px',
                display: 'flex', flexDirection: 'column', gap: 12
              }}>
                {messages.map((msg, i) => (
                    <div key={i} style={{
                      display: 'flex',
                      flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                      alignItems: 'flex-start', gap: 8
                    }}>
                      <div style={{
                        width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                        background: msg.role === 'ai' ? '#e8f5e9' : '#e3f2fd',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14
                      }}>
                        {msg.role === 'ai' ? '🌿' : '😊'}
                      </div>

                      <div style={{ maxWidth: '80%', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {msg.content && (
                            <div style={{
                              background: msg.role === 'ai' ? '#f8f9fa' : '#339af0',
                              color: msg.role === 'ai' ? '#2c3e50' : 'white',
                              padding: '8px 12px', fontSize: 13, lineHeight: 1.6,
                              borderRadius: msg.role === 'ai' ? '4px 12px 12px 12px' : '12px 4px 12px 12px',
                              whiteSpace: 'pre-wrap'
                            }}>
                              {msg.content}
                            </div>
                        )}

                        {msg.aiResult && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <div style={{
                                background: '#f8f9fa', borderRadius: '4px 12px 12px 12px',
                                padding: '8px 12px', fontSize: 12
                              }}>
                                <div style={{ fontWeight: 'bold', marginBottom: 4, color: '#2c3e50' }}>
                                  {msg.aiResult.goOut ? '✅ 외출 가능해요!' : '⚠️ 외출 주의하세요!'}
                                </div>
                                <div style={{ color: '#495057', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                                  {msg.aiResult.recommendation}
                                </div>
                                <div style={{
                                  marginTop: 6, padding: '4px 8px',
                                  background: '#e8f5e9', borderRadius: 6, fontSize: 11, color: '#2f9e44'
                                }}>
                                  💡 {msg.aiResult.tip}
                                </div>
                              </div>

                              {msg.summary && (
                                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          <span style={{ background: '#fff3cd', borderRadius: 20, padding: '3px 8px', fontSize: 10, color: '#856404' }}>
                            PM2.5 {msg.summary.avgPM25}㎍/㎥
                          </span>
                                    <span style={{ background: '#f8d7da', borderRadius: 20, padding: '3px 8px', fontSize: 10, color: '#721c24' }}>
                            최악 {msg.summary.worstDistrict}
                          </span>
                                    <span style={{ background: '#d1ecf1', borderRadius: 20, padding: '3px 8px', fontSize: 10, color: '#0c5460' }}>
                            쉼터 {msg.summary.totalShelters}개
                          </span>
                                  </div>
                              )}

                              <div style={{ display: 'flex', gap: 8 }}>
                                {msg.recommendedParks && msg.recommendedParks.length > 0 && (
                                    <div style={{ flex: 1 }}>
                                      <div style={{ fontSize: 10, color: '#868e96', marginBottom: 4, fontWeight: 'bold' }}>🌳 추천 공원</div>
                                      {msg.recommendedParks.map((park, j) => (
                                          <div key={j} style={{
                                            background: '#f0fff4', border: '1px solid #b2f2bb',
                                            borderRadius: 6, padding: '4px 8px', fontSize: 10, marginBottom: 3
                                          }}>
                                            <div style={{ fontWeight: 'bold', color: '#2f9e44' }}>{park.name}</div>
                                            <div style={{ color: '#868e96' }}>{park.district}</div>
                                          </div>
                                      ))}
                                    </div>
                                )}
                                {msg.recommendedShelters && msg.recommendedShelters.length > 0 && (
                                    <div style={{ flex: 1 }}>
                                      <div style={{ fontSize: 10, color: '#868e96', marginBottom: 4, fontWeight: 'bold' }}>🏠 추천 쉼터</div>
                                      {msg.recommendedShelters.map((shelter, j) => (
                                          <div key={j} style={{
                                            background: '#f0f9ff', border: '1px solid #bde0fe',
                                            borderRadius: 6, padding: '4px 8px', fontSize: 10, marginBottom: 3
                                          }}>
                                            <div style={{ fontWeight: 'bold', color: '#1971c2' }}>{shelter.name}</div>
                                            <div style={{ color: '#868e96' }}>{shelter.type2} · {shelter.capacity}명</div>
                                          </div>
                                      ))}
                                    </div>
                                )}
                              </div>
                            </div>
                        )}
                      </div>
                    </div>
                ))}

                {loading && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                      <div style={{
                        width: 28, height: 28, borderRadius: '50%', background: '#e8f5e9',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14
                      }}>🌿</div>
                      <div style={{
                        background: '#f8f9fa', padding: '8px 12px',
                        borderRadius: '4px 12px 12px 12px', fontSize: 12, color: '#adb5bd'
                      }}>분석 중이에요 ✨</div>
                    </div>
                )}
              </div>

              {/* 빠른 선택 */}
              <div style={{
                padding: '6px 12px', borderTop: '1px solid #f1f3f5',
                display: 'flex', gap: 6, overflowX: 'auto', flexShrink: 0
              }}>
                {QUICK_INPUTS.map(text => (
                    <button key={text} onClick={() => handleSend(text)} disabled={loading} style={{
                      padding: '4px 10px', borderRadius: 20, flexShrink: 0,
                      border: '1px solid #dee2e6', background: 'white',
                      color: '#495057', cursor: loading ? 'not-allowed' : 'pointer', fontSize: 11
                    }}>{text}</button>
                ))}
              </div>

              {/* 입력창 */}
              <div style={{
                padding: '8px 12px', borderTop: '1px solid #f1f3f5',
                display: 'flex', gap: 8, alignItems: 'flex-end', flexShrink: 0
              }}>
            <textarea
                value={userInput}
                onChange={e => setUserInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
                placeholder="상황을 입력해주세요... (Enter로 전송)"
                disabled={loading}
                style={{
                  flex: 1, height: 36, borderRadius: 10, border: '1px solid #dee2e6',
                  padding: '6px 12px', fontSize: 13, resize: 'none', outline: 'none',
                  fontFamily: 'sans-serif', lineHeight: 1.5
                }}
            />
                <button onClick={() => handleSend()} disabled={loading || !userInput.trim()} style={{
                  width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                  background: loading || !userInput.trim() ? '#adb5bd' : '#339af0',
                  color: 'white', border: 'none', fontSize: 16,
                  cursor: loading || !userInput.trim() ? 'not-allowed' : 'pointer',
                }}>➤</button>
              </div>
            </div>
          </div>
        </div>

        {/* 출처 */}
        <div style={{
          background: 'white', borderTop: '1px solid #e9ecef',
          padding: '6px 24px', fontSize: 11, color: '#adb5bd',
          textAlign: 'center', flexShrink: 0
        }}>
          데이터 출처: 서울 열린데이터광장 | 실시간 대기질 · 공원 · 무더위쉼터 · AI: OpenAI GPT-4o-mini
        </div>
      </div>
  )
}