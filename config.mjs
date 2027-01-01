// 여기만 채우면 켜진다. 비워두면 통계도 광고도 결제도 꺼져 있다. 비밀 키는 절대 여기에 적지 않는다(누구나 볼 수 있는 파일).
export const STATS = 'natnachi' // 방문자 수: GoatCounter에서 만든 코드(코드.goatcounter.com의 앞부분)
export const AD = { unit: '', width: 320, height: 100 } // 카카오 애드핏에서 받은 광고단위 ID(DAN-...)
export const PAY = { clientKey: '', price: 1900, name: '낯낱이 노트' } // 토스페이먼츠 클라이언트 키(test_ck_... 또는 live_ck_...)
// 전자상거래법에 따라 보여줘야 하는 판매자 정보. 한 칸이라도 비면 결제가 켜지지 않는다.
export const SELLER = { 상호: '', 대표자: '', 사업자등록번호: '', '통신판매업 신고': '', 주소: '', 전화: '', 이메일: '' }
export const selling = (pay = PAY, seller = SELLER) => Boolean(pay.clientKey) && Object.values(seller).every(Boolean)
