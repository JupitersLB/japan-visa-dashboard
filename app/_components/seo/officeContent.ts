import type { Metadata } from 'next'
import type { ApplicationLocation, ApplicationType } from '@/utils/types'
import { ESTAT_DATASET_ID, getSiteUrl, SITE_NAME } from './seoConfig'

export type SupportedLocale = 'en' | 'ja'

export const OFFICE_LOCATION_SLUGS = [
  'tokyo',
  'osaka',
  'nagoya',
  'yokohama',
  'fukuoka',
  'sapporo',
  'sendai',
  'hiroshima',
  'kobe',
  'takamatsu',
  'naha',
  'total',
] as const

export type OfficeLocationSlug = (typeof OFFICE_LOCATION_SLUGS)[number]

export const OFFICE_APPLICATION_SLUGS = [
  'permanent-residence',
  'visa-extension',
  'status-change',
] as const

export type OfficeApplicationSlug = (typeof OFFICE_APPLICATION_SLUGS)[number]

export type OfficeProfile = {
  slug: OfficeLocationSlug
  apiLocation: ApplicationLocation
  nameEn: string
  nameJa: string
  bureauTitleEn: string
  bureauTitleJa: string
  prefecturesEn: string
  prefecturesJa: string
  hierarchyNoteEn: string | null
  hierarchyNoteJa: string | null
  prApprovalRate12m: number
  prBacklogRatioHint: string
  queueTier: 'very-high' | 'high' | 'moderate' | 'faster' | 'national'
  prContextEn: string
  prContextJa: string
  seasonalPatternEn: string
  seasonalPatternJa: string
  localTipEn: string
  localTipJa: string
}

export type ApplicationTypeProfile = {
  slug: OfficeApplicationSlug
  apiValue: ApplicationType
  titleEn: string
  titleJa: string
  shortLabelEn: string
  shortLabelJa: string
  summaryEn: string
  summaryJa: string
  queueBehaviorEn: string
  queueBehaviorJa: string
  feeRuleEn: string
  feeRuleJa: string
  approvalContextEn: string
  approvalContextJa: string
  typicalApprovalRateEn: string
  typicalApprovalRateJa: string
}

export const OFFICE_PROFILES: Record<OfficeLocationSlug, OfficeProfile> = {
  tokyo: {
    slug: 'tokyo',
    apiLocation: 'tokyo',
    nameEn: 'Tokyo',
    nameJa: '東京',
    bureauTitleEn: 'Tokyo Regional Immigration Services Bureau',
    bureauTitleJa: '東京出入国在留管理局',
    prefecturesEn:
      'Tokyo, Saitama, Chiba, Ibaraki, Tochigi, Gunma, Yamanashi, Nagano, Niigata, and Kanagawa (via Yokohama District)',
    prefecturesJa:
      '東京都・埼玉県・千葉県・茨城県・栃木県・群馬県・山梨県・長野県・新潟県（神奈川県は横浜支局管轄）',
    hierarchyNoteEn:
      'Yokohama District Office operates under Tokyo Regional Bureau; Tokyo’s e-Stat figures include regional jurisdiction load.',
    hierarchyNoteJa:
      '横浜支局は東京出入国在留管理局の管内支局であり、統計上も広域管轄の一部として位置づけられます。',
    prApprovalRate12m: 45.1,
    prBacklogRatioHint: '~25.9 months',
    queueTier: 'very-high',
    prContextEn:
      'Tokyo handles Japan’s single largest residence queue and experienced an extraordinary September 2026 surge (24,239 PR filings in one month, 3.36× normal) ahead of the October 1, 2026 fee hike. Over the trailing 12 months through September 2026, Tokyo’s PR approval rate fell to 45.1% (down from 78.5% in early 2025), reflecting strict tax, pension, and income screening alongside multi-year backlog volatility.',
    prContextJa:
      '東京入管は全国最大の審査規模を抱えており、2026年10月の手数料改定直前（2026年9月）には永住申請が単月24,239件（通常の3.36倍）に急増しました。直近12か月の永住許可率は45.1%まで低下しており、住民税・年金・世帯収入の確認強化と長期化する滞留の双方に注意が必要です。',
    seasonalPatternEn:
      'Tokyo PR throughput historically dips to 0.77×–0.78× of its annual baseline in April and May as examiners shift toward spring student and work status changes (March peak ~1.40× nationally) and June visa extensions (~1.22×), before recovering toward 1.17× in December.',
    seasonalPatternJa:
      '東京入管では3月の在留資格変更・6月の在留期間更新の繁忙期に審査官が優先配置される傾向があり、4〜5月の永住処理件数は平年比0.77〜0.78倍まで低下し、12月にかけて1.17倍前後へ回復する季節性が見られます。',
    localTipEn:
      'Applicants residing in western Tokyo or neighboring prefectures can often avoid Shinagawa main hall queues by filing at Tachikawa, Saitama, Chiba, or Matsudo branches, though PR substantive screening is still centralized under Tokyo Regional Bureau.',
    localTipJa:
      '品川本局の窓口は大変混雑しますが、立川・さいたま・千葉・松戸などの出張所でも申請受付が可能です。ただし、永住許可の本審査は東京入管の管轄体制で進められる点に留意してください。',
  },
  osaka: {
    slug: 'osaka',
    apiLocation: 'osaka',
    nameEn: 'Osaka',
    nameJa: '大阪',
    bureauTitleEn: 'Osaka Regional Immigration Services Bureau',
    bureauTitleJa: '大阪出入国在留管理局',
    prefecturesEn:
      'Osaka, Kyoto, Nara, Shiga, Wakayama, and Hyogo (via Kobe District)',
    prefecturesJa:
      '大阪府・京都府・奈良県・滋賀県・和歌山県（兵庫県は神戸支局管轄）',
    hierarchyNoteEn:
      'Kobe District Office operates under Osaka Regional Bureau; summing Osaka and Kobe separately double-counts district totals.',
    hierarchyNoteJa:
      '神戸支局は大阪出入国在留管理局の管内支局のため、大阪と神戸を単純合算すると重複計上になります。',
    prApprovalRate12m: 62.2,
    prBacklogRatioHint: '~27.1 months',
    queueTier: 'very-high',
    prContextEn:
      'Osaka maintains Japan’s second-largest international resident intake across the Kansai corridor. Its PR backlog-to-throughput ratio (~27.1 months as of September 2026) rivals Tokyo following pre-fee-hike filings, though Osaka’s 12-month PR approval rate (62.2%) remains 17.1 percentage points higher than Tokyo’s.',
    prContextJa:
      '大阪入管は関西圏全体を支える全国2位規模の窓口です。2026年9月時点の永住滞留比率は約27.1か月と東京に匹敵する長さとなっていますが、直近12か月の永住許可率は62.2%と東京（45.1%）を大きく上回っています。',
    seasonalPatternEn:
      'Kansai university admissions and hospitality/service hiring drive heavy March–April status changes and early-summer renewal waves at the Cosmo Square (Sakishima) bureau, temporarily slowing PR clearance during spring.',
    seasonalPatternJa:
      '咲洲（コスモスクエア）の本局では、関西圏の大学進学・就職が集中する3〜4月に在留資格変更が急増し、初夏の更新ピークと重なる時期に永住審査のペースが一時的に鈍化する傾向があります。',
    localTipEn:
      'Kansai residents outside Osaka City can file extensions and status changes at Kyoto, Nara, Otsu, or Wakayama branch offices, or use ISA’s Online Residence Application System for eligible corporate/individual renewals.',
    localTipJa:
      '大阪市外にお住まいの方は京都・奈良・大津・和歌山出張所での申請や、オンライン在留申請システムの活用により窓口待ち時間を大幅に削減できます。',
  },
  nagoya: {
    slug: 'nagoya',
    apiLocation: 'nagoya',
    nameEn: 'Nagoya',
    nameJa: '名古屋',
    bureauTitleEn: 'Nagoya Regional Immigration Services Bureau',
    bureauTitleJa: '名古屋出入国在留管理局',
    prefecturesEn: 'Aichi, Mie, Shizuoka, Gifu, Fukui, Toyama, and Ishikawa',
    prefecturesJa: '愛知県・三重県・静岡県・岐阜県・福井県・富山県・石川県',
    hierarchyNoteEn: null,
    hierarchyNoteJa: null,
    prApprovalRate12m: 65.2,
    prBacklogRatioHint: '~14.7 months',
    queueTier: 'moderate',
    prContextEn:
      'Nagoya serves the Tokai manufacturing belt and Hokuriku region with high steady volume across Engineer, Specified Skilled Worker (SSW), and long-term family residents. Despite large absolute intake, Nagoya’s PR backlog ratio (~14.7 months) is nearly a full year shorter than Tokyo or Osaka, with a solid 65.2% 12-month PR approval rate.',
    prContextJa:
      '名古屋入管は東海ものづくり圏と北陸3県を管轄し、技術者・特定技能・定住者など幅広い在留申請を安定処理しています。申請総数が多いにもかかわらず永住滞留比率は約14.7か月と東京・大阪より約1年短く、直近12か月の許可率も65.2%と安定しています。',
    seasonalPatternEn:
      'Industrial hiring cohorts in April and October create predictable renewal clusters at Nagoya’s Minato-ku bureau, while elastic examiner staffing keeps extensions and status changes closely aligned with the 2-month statutory grace period.',
    seasonalPatternJa:
      '港区の本局では4月・10月の製造業採用期に合わせて更新・変更申請が増えますが、滞留に応じた処理能力の調整が機能しており、在留期間更新・変更は特例期間内に収まるケースが大半です。',
    localTipEn:
      'Applicants in Shizuoka, Hamamatsu, Gifu, Yokkaichi, Toyama, or Kanazawa can file at local branch offices instead of traveling to Nagoya Minato-ku, and should keep multi-year municipal tax certificates ready before applying for PR.',
    localTipJa:
      '静岡・浜松・岐阜・四日市・富山・金沢などの出張所が利用可能です。永住申請では直近数年分の課税・納税証明書の納付期限遵守（遅延なし）を事前に確認しておくとスムーズです。',
  },
  yokohama: {
    slug: 'yokohama',
    apiLocation: 'yokohama',
    nameEn: 'Yokohama',
    nameJa: '横浜',
    bureauTitleEn: 'Yokohama District Immigration Office',
    bureauTitleJa: '東京出入国在留管理局 横浜支局',
    prefecturesEn:
      'Kanagawa Prefecture (Yokohama, Kawasaki, Sagamihara, Shonan)',
    prefecturesJa: '神奈川県全域（横浜・川崎・相模原・湘南地域など）',
    hierarchyNoteEn:
      'Yokohama is a District Office under the Tokyo Regional Immigration Services Bureau, tracked separately in e-Stat.',
    hierarchyNoteJa:
      '横浜支局は東京出入国在留管理局の管内支局ですが、e-Stat統計では独立した地域区分として公表されています。',
    prApprovalRate12m: 70.7,
    prBacklogRatioHint: '~18–21 months',
    queueTier: 'high',
    prContextEn:
      'Yokohama District Office serves Kanagawa’s large commuter and international corporate population. Remarkably, its trailing 12-month PR approval rate stands at 70.7% — more than 25 percentage points above Tokyo’s 45.1% — making Yokohama one of the highest-approval major metropolitan offices in Japan.',
    prContextJa:
      '横浜支局は神奈川県内の大規模な外国人居住者・外資系企業勤務者を管轄しています。直近12か月の永住許可率は70.7%に達しており、隣接する東京本局（45.1%）より25ポイント以上高い水準を維持しています。',
    seasonalPatternEn:
      'Like Tokyo, Yokohama experiences sharp March status-change demand from university graduates and corporate transfers in Yokohama and Kawasaki, plus early-summer extension volume before stabilizing in autumn.',
    seasonalPatternJa:
      '横浜・川崎エリアの大学卒業生や企業転勤の影響で3月に資格変更が集中し、初夏に更新件数が増える季節変動がありますが、秋口以降は比較的安定した処理ペースに戻ります。',
    localTipEn:
      'Yokohama’s main office near Shin-Sugita Station can fill up early on Mondays and Fridays; Kawasaki branch office handles eligible applications for Kawasaki residents.',
    localTipJa:
      '新杉田駅近くの横浜支局は月曜・金曜の午前中が特に混雑します。川崎市在住の方は川崎出張所の対象手続きもあわせて確認してください。',
  },
  fukuoka: {
    slug: 'fukuoka',
    apiLocation: 'fukuoka',
    nameEn: 'Fukuoka',
    nameJa: '福岡',
    bureauTitleEn: 'Fukuoka Regional Immigration Services Bureau',
    bureauTitleJa: '福岡出入国在留管理局',
    prefecturesEn:
      'Fukuoka, Saga, Nagasaki, Oita, Kumamoto, Miyazaki, Kagoshima, and Okinawa (via Naha District)',
    prefecturesJa:
      '福岡県・佐賀県・長崎県・大分県・熊本県・宮崎県・鹿児島県（沖縄県は那覇支局管轄）',
    hierarchyNoteEn:
      'Naha District Office operates under Fukuoka Regional Bureau.',
    hierarchyNoteJa: '那覇支局は福岡出入国在留管理局の管内支局です。',
    prApprovalRate12m: 54.3,
    prBacklogRatioHint: '~15–18 months',
    queueTier: 'moderate',
    prContextEn:
      'Fukuoka covers all of Kyushu and is experiencing rapid growth from semiconductor investments in Kumamoto, startup visa holders in Fukuoka City, and international students. Its 12-month PR approval rate is 54.3%, sitting slightly above the 53.2% national average while maintaining shorter backlogs than Tokyo and Osaka.',
    prContextJa:
      '福岡入管は九州全域を管轄し、熊本地域の半導体関連投資や福岡市のスタートアップ・留学生増加により申請件数が伸長しています。直近12か月の永住許可率は54.3%で全国平均（53.2%）をわずかに上回り、滞留期間は東京・大阪より短めです。',
    seasonalPatternEn:
      'Kyushu’s large student population drives pronounced March and September status-change and renewal surges, while PR monthly throughput remains steadier through late autumn and winter.',
    seasonalPatternJa:
      '九州地域の留学生比率の高さから3月・9月の進級・就職シーズンに更新・変更申請が大きく増加しますが、秋冬は永住審査が着実に進む傾向があります。',
    localTipEn:
      'Residents outside Fukuoka Prefecture can file via Kitakyushu, Kumamoto, Nagasaki, Kagoshima, Oita, Miyazaki, or Saga branches to save travel time.',
    localTipJa:
      '福岡県外にお住まいの方は北九州・熊本・長崎・鹿児島・大分・宮崎・佐賀の各出張所で申請受付が可能です。',
  },
  sapporo: {
    slug: 'sapporo',
    apiLocation: 'sapporo',
    nameEn: 'Sapporo',
    nameJa: '札幌',
    bureauTitleEn: 'Sapporo Regional Immigration Services Bureau',
    bureauTitleJa: '札幌出入国在留管理局',
    prefecturesEn: 'Hokkaido (all subprefectures)',
    prefecturesJa: '北海道全域',
    hierarchyNoteEn: null,
    hierarchyNoteJa: null,
    prApprovalRate12m: 64.6,
    prBacklogRatioHint: '~14–16 months',
    queueTier: 'faster',
    prContextEn:
      'Sapporo processes residence filings across all of Hokkaido, including agriculture, tourism/hospitality, semiconductor (Chitose), and academic researchers. Its 12-month PR approval rate (64.6%) and manageable backlog provide significantly faster, more predictable turnaround than Kanto or Kansai.',
    prContextJa:
      '札幌入管は北海道全域の農業・観光・半導体（千歳エリア）・大学研究関連の在留申請を管轄しています。直近12か月の永住許可率は64.6%と良好で、関東・関西圏と比べて審査見通しが立てやすい傾向にあります。',
    seasonalPatternEn:
      'Winter tourism hiring (November–December) and spring agricultural/university intakes (March–April) drive distinct extension and status-change bumps across Hokkaido.',
    seasonalPatternJa:
      '冬季観光シーズン前の11〜12月と、春の農業・大学入学期の3〜4月に更新・変更申請が増える北海道特有の季節パターンがあります。',
    localTipEn:
      'Applicants in Asahikawa, Hakodate, Kushiro, or Wakkanai can use regional branch counters instead of traveling to Sapporo Odori.',
    localTipJa:
      '旭川・函館・釧路・稚内などの出張所を利用でき、遠方から札幌大通の本局へ移動する負担を減らせます。',
  },
  sendai: {
    slug: 'sendai',
    apiLocation: 'sendai',
    nameEn: 'Sendai',
    nameJa: '仙台',
    bureauTitleEn: 'Sendai Regional Immigration Services Bureau',
    bureauTitleJa: '仙台出入国在留管理局',
    prefecturesEn: 'Miyagi, Fukushima, Yamagata, Iwate, Akita, and Aomori',
    prefecturesJa: '宮城県・福島県・山形県・岩手県・秋田県・青森県（東北6県）',
    hierarchyNoteEn: null,
    hierarchyNoteJa: null,
    prApprovalRate12m: 55.2,
    prBacklogRatioHint: '~14–17 months',
    queueTier: 'moderate',
    prContextEn:
      'Sendai administers all six Tohoku prefectures, serving Tohoku University researchers, regional manufacturers, and healthcare/caregiver workers. Its 12-month PR approval rate stands at 55.2% with lower absolute backlog congestion than Japan’s largest metro hubs.',
    prContextJa:
      '仙台入管は東北6県を管轄し、東北大学などの研究機関・地域製造業・介護分野の在留者を支えています。直近12か月の永住許可率は55.2%で、大都市圏と比べて大幅な滞留遅延は抑えられています。',
    seasonalPatternEn:
      'Spring academic graduation and corporate onboarding push March–April status changes higher, while summer and autumn generally offer crisp processing for extensions and steady PR throughput.',
    seasonalPatternJa:
      '3〜4月は大学卒業・新卒採用に伴う資格変更が集中しますが、夏から秋にかけては更新・永住ともに安定した処理ペースで推移します。',
    localTipEn:
      'Applicants across Tohoku can file at Aomori, Morioka, Akita, Sakata, or Koriyama branch offices rather than commuting to Sendai.',
    localTipJa:
      '青森・盛岡・秋田・酒田・郡山などの出張所が設置されているため、仙台本局まで遠距離移動せずに手続きできます。',
  },
  hiroshima: {
    slug: 'hiroshima',
    apiLocation: 'hiroshima',
    nameEn: 'Hiroshima',
    nameJa: '広島',
    bureauTitleEn: 'Hiroshima Regional Immigration Services Bureau',
    bureauTitleJa: '広島出入国在留管理局',
    prefecturesEn: 'Hiroshima, Okayama, Yamaguchi, Tottori, and Shimane',
    prefecturesJa: '広島県・岡山県・山口県・鳥取県・島根県（中国5県）',
    hierarchyNoteEn: null,
    hierarchyNoteJa: null,
    prApprovalRate12m: 72.9,
    prBacklogRatioHint: '~13–15 months',
    queueTier: 'faster',
    prContextEn:
      'Hiroshima covers the five Chugoku prefectures and leads all 11 regional bureaus in trailing 12-month PR approval rate at 72.9% — nearly 28 percentage points above Tokyo. Lower congestion and steady monthly completions keep both PR and short-term visa queues relatively brisk.',
    prContextJa:
      '広島入管は中国5県を管轄し、直近12か月の永住許可率は72.9%と全国11局・支局の中で最高水準を記録しています。滞留負荷も比較的低く、永住・更新ともに見通しが良好です。',
    seasonalPatternEn:
      'Automotive, shipbuilding, and regional university calendars create moderate March and June filing peaks, with quick recovery throughout late summer and winter.',
    seasonalPatternJa:
      '自動車・造船業や大学の年度替わりに合わせて3月・6月に申請が増えますが、夏後半から冬にかけて速やかに通常ペースへ戻ります。',
    localTipEn:
      'Residents in Okayama, Shimonoseki, Fukuyama, Matsue, or Sakaiminato can submit at local branches across the Chugoku region.',
    localTipJa:
      '岡山・下関・福山・松江・境港の各出張所で窓口受付が行われており、地域住民の利便性が高い体制です。',
  },
  kobe: {
    slug: 'kobe',
    apiLocation: 'kobe',
    nameEn: 'Kobe',
    nameJa: '神戸',
    bureauTitleEn: 'Kobe District Immigration Office',
    bureauTitleJa: '大阪出入国在留管理局 神戸支局',
    prefecturesEn: 'Hyogo Prefecture (Kobe, Nishinomiya, Himeji, Amagasaki)',
    prefecturesJa: '兵庫県全域（神戸・西宮・姫路・尼崎など）',
    hierarchyNoteEn:
      'Kobe is a District Office under the Osaka Regional Immigration Services Bureau, tracked separately in e-Stat.',
    hierarchyNoteJa:
      '神戸支局は大阪出入国在留管理局の管内支局ですが、e-Stat統計では独立した地域区分として公表されています。',
    prApprovalRate12m: 71.1,
    prBacklogRatioHint: '~28.7 months',
    queueTier: 'very-high',
    prContextEn:
      'Kobe District Office combines two contrasting metrics: the highest PR backlog-to-throughput ratio in Japan (~28.7 months as of September 2026) alongside the second-highest 12-month PR approval rate nationwide (71.1%). Applicants should plan for a long wait while maintaining complete tax and pension compliance.',
    prContextJa:
      '神戸支局は全国最長クラスの永住滞留比率（2026年9月時点で約28.7か月）を抱える一方、直近12か月の永住許可率は71.1%と全国2位の高水準です。長期審査を前提に、現行ビザの更新スケジュールも並行して管理することが重要です。',
    seasonalPatternEn:
      'Port logistics, international trade, and Hyogo university intakes lift spring status changes and early-summer renewals, stretching PR turnaround further during Q2.',
    seasonalPatternJa:
      '港湾・貿易企業や兵庫県内の大学新年度に合わせて春の資格変更と初夏の更新が増加し、第2四半期は永住処理がやや緩やかになります。',
    localTipEn:
      'Himeji branch serves western Hyogo residents for eligible residence filings; remember that a pending PR application does not extend an expiring status of residence.',
    localTipJa:
      '兵庫県西部にお住まいの方は姫路出張所も利用可能です。なお、永住申請中でも現行の在留期限は自動延長されないため、期限前の更新手続きを忘れないようにしてください。',
  },
  takamatsu: {
    slug: 'takamatsu',
    apiLocation: 'takamatsu',
    nameEn: 'Takamatsu',
    nameJa: '高松',
    bureauTitleEn: 'Takamatsu Regional Immigration Services Bureau',
    bureauTitleJa: '高松出入国在留管理局',
    prefecturesEn: 'Kagawa, Ehime, Tokushima, and Kochi (Shikoku)',
    prefecturesJa: '香川県・愛媛県・徳島県・高知県（四国4県）',
    hierarchyNoteEn: null,
    hierarchyNoteJa: null,
    prApprovalRate12m: 63.7,
    prBacklogRatioHint: '~12.7 months',
    queueTier: 'faster',
    prContextEn:
      'Takamatsu administers all four Shikoku prefectures and consistently posts Japan’s leanest PR backlog-to-throughput ratio (~12.7 months as of September 2026) — less than half the backlog ratio of Tokyo, Osaka, or Kobe — paired with a strong 63.7% 12-month PR approval rate.',
    prContextJa:
      '高松入管は四国4県を管轄し、2026年9月時点の永住滞留比率は約12.7か月と全国で最も短い水準を維持しています。東京・大阪・神戸の半分以下の滞留負荷に加え、直近12か月の許可率も63.7%と安定しています。',
    seasonalPatternEn:
      'Smaller monthly case counts mean individual monthly throughput percentages can look noisier than Tokyo, so reading P20–P80 ranges rather than a single month is especially helpful in Shikoku.',
    seasonalPatternJa:
      '申請母数が大都市圏より小さいため単月の増減率が大きく見えやすいものの、年間を通じた処理は安定しており、P20〜P80のレンジで目安を見るのが有効です。',
    localTipEn:
      'Residents in Matsuyama, Kochi, or Komatsushima can submit residence applications via local Shikoku branches instead of traveling to Takamatsu.',
    localTipJa:
      '松山・高知・小松島の各出張所で申請手続きが可能なため、香川県外からもアクセスしやすい体制です。',
  },
  naha: {
    slug: 'naha',
    apiLocation: 'naha',
    nameEn: 'Naha',
    nameJa: '那覇',
    bureauTitleEn: 'Naha District Immigration Office',
    bureauTitleJa: '福岡出入国在留管理局 那覇支局',
    prefecturesEn: 'Okinawa Prefecture',
    prefecturesJa: '沖縄県全域',
    hierarchyNoteEn:
      'Naha is a District Office under the Fukuoka Regional Immigration Services Bureau, tracked separately in e-Stat.',
    hierarchyNoteJa:
      '那覇支局は福岡出入国在留管理局の管内支局ですが、e-Stat統計では独立した地域区分として公表されています。',
    prApprovalRate12m: 58.3,
    prBacklogRatioHint: '~14–17 months',
    queueTier: 'moderate',
    prContextEn:
      'Naha District Office handles Okinawa’s diverse mix of hospitality/tourism staff, OIST researchers, international families, and long-term residents. Its trailing 12-month PR approval rate is 58.3% with moderate backlog ratios well below mainland megacities.',
    prContextJa:
      '那覇支局は沖縄県の観光・ホスピタリティ人材、研究機関（OIST等）、国際結婚世帯などの在留申請を扱っています。直近12か月の永住許可率は58.3%で、本土の大都市圏と比べて滞留負荷は穏やかです。',
    seasonalPatternEn:
      'Resort and tourism hiring peaks ahead of summer and Golden Week lift spring extensions and status changes across Okinawa.',
    seasonalPatternJa:
      'ゴールデンウィークおよび夏季観光シーズン前の採用増により、春先に在留期間更新・資格変更の件数が増える傾向があります。',
    localTipEn:
      'Applicants on Miyakojima or Ishigaki can check Miyako and Ishigaki branch schedules before flying to Naha.',
    localTipJa:
      '宮古島・石垣島など離島地域の方は、宮古島・石垣出張所の受付日程も事前に確認しておくと便利です。',
  },
  total: {
    slug: 'total',
    apiLocation: 'total',
    nameEn: 'Nationwide (All Japan)',
    nameJa: '全国合計',
    bureauTitleEn:
      'All Regional Immigration Bureaus in Japan (Nationwide Total)',
    bureauTitleJa: '全国出入国在留管理局 合計（日本全国）',
    prefecturesEn:
      'All 47 prefectures across 8 regional bureaus, 3 district offices, and 4 airport branches',
    prefecturesJa: '全国47都道府県（8地方局・3支局・4空港支局の全国集計）',
    hierarchyNoteEn:
      'Nationwide e-Stat totals avoid double-counting district offices (Yokohama, Kobe, Naha) inside their parent regional bureaus.',
    hierarchyNoteJa:
      'e-Statの全国合計は、横浜・神戸・那覇などの支局分を重複計上しない公式集計値です。',
    prApprovalRate12m: 53.2,
    prBacklogRatioHint: '~21–24 months',
    queueTier: 'national',
    prContextEn:
      'Japan’s foreign resident population reached a record 4,281,026 in June 2026, and nationwide Permanent Residence filings surged 3.19× to 43,110 in September 2026 ahead of the October 1, 2026 ¥200,000 approval fee. Nationally, the trailing 12-month PR approval rate sits at 53.2%, masking a stark regional gap between Tokyo (45.1%) and Hiroshima (72.9%).',
    prContextJa:
      '日本の在留外国人数は2026年6月時点で過去最高の428万1,026人に達し、2026年10月の永住手数料20万円改定直前（2026年9月）には全国の永住申請が43,110件（通常の3.19倍）へ急増しました。全国平均の永住許可率は53.2%ですが、東京（45.1%）と広島（72.9%）の間には大きな地域差があります。',
    seasonalPatternEn:
      'Nationwide ISA statistics show strong fiscal-year seasonality: status changes surge to ~1.40× in March and extensions peak near ~1.22× in June, temporarily diverting examiner capacity away from Permanent Residence queues during spring.',
    seasonalPatternJa:
      '全国統計では3月の在留資格変更（平年比約1.40倍）と6月の在留期間更新（約1.22倍）に明確な季節ピークがあり、春期は永住審査の処理ペースが一時的に低下する構造となっています。',
    localTipEn:
      'Because actual processing waits vary by more than 2× across regional bureaus (from ~12.7 months in Takamatsu to ~25.9–28.7 months in Tokyo, Osaka, and Kobe), always switch to your specific regional bureau for personal timeline planning.',
    localTipJa:
      '実際の待ち時間は地方局によって2倍以上の差（高松約12.7か月 vs 東京・大阪・神戸約25.9〜28.7か月）があるため、ご自身の管轄局ページで個別の予測を確認してください。',
  },
}

export const APPLICATION_TYPE_PROFILES: Record<
  OfficeApplicationSlug,
  ApplicationTypeProfile
> = {
  'permanent-residence': {
    slug: 'permanent-residence',
    apiValue: 'permanent_residence',
    titleEn: 'Permanent Residence (PR)',
    titleJa: '永住許可（永住権）',
    shortLabelEn: 'Permanent Residence',
    shortLabelJa: '永住権',
    summaryEn:
      'Multi-month buffer queue covering 10-year residency, Spouse, and HSP 70/80-point PR filings.',
    summaryJa:
      '原則10年居住・配偶者特例・高度専門職70/80点ルートを含む永住許可申請の審査待ち予測。',
    queueBehaviorEn:
      'Permanent Residence behaves as ISA’s inelastic buffer queue: examiners prioritize time-bound extensions and status changes during spring rushes, causing PR backlogs to stretch into 12–28+ months at major bureaus. Because e-Stat aggregates all PR pathways into one bucket, straightforward HSP 80-point or spouse files and complex cases with supplemental document requests (tsuikan / 追加資料提出通知書) can finish earlier or later than the cohort median.',
    queueBehaviorJa:
      '永住許可申請は、更新・変更のような法定の特例期間がないため繁忙期に後回しになりやすい「非弾力的バッファキュー」の性質を持ちます。e-Stat統計は高度専門職（80点/70点）・配偶者・10年居住ルートを合算しているため、追加資料提出通知書（追完）の有無や審査内容によって個人の結果時期は中央値から前後します。',
    feeRuleEn:
      'Post-October 1, 2026 Fee & Visa Expiry Rule: Japan raised the Permanent Residence approval revenue-stamp fee 20× from ¥10,000 to ¥200,000 on October 1, 2026, alongside stricter household income, tax, and pension verification. Crucially, a pending PR application does NOT extend your current visa — you must still file a timely visa extension before your residence card expires.',
    feeRuleJa:
      '2026年10月1日以降の手数料・在留期限ルール：永住許可の収入印紙手数料は2026年10月より1万円から20万円へ引き上げられ、納税・年金・世帯収入の確認も厳格化されました。また、永住許可を申請中でも現在の在留期限は自動延長されないため、在留カード期限前に別途「在留期間更新」を行う必要があります。',
    approvalContextEn:
      'PR approval rates vary dramatically by regional bureau (45.1% in Tokyo vs 70.7% in Yokohama and 72.9% in Hiroshima over the 12 months through September 2026), making clean tax/pension records essential.',
    approvalContextJa:
      '永住許可率は管轄局によって大きく異なり（直近12か月で東京45.1%に対し横浜70.7%、広島72.9%）、住民税・社会保険料の納付期限厳守が極めて重要です。',
    typicalApprovalRateEn: '53.2% nationwide (45.1%–72.9% by bureau)',
    typicalApprovalRateJa: '全国平均53.2%（管轄局により45.1%〜72.9%）',
  },
  'visa-extension': {
    slug: 'visa-extension',
    apiValue: 'extension',
    titleEn: 'Visa Extension (Renewal)',
    titleJa: '在留期間更新（ビザ更新）',
    shortLabelEn: 'Visa Extension',
    shortLabelJa: 'ビザ更新',
    summaryEn:
      'Backlog-elastic renewal queue for work, spouse, student, and family residence cards.',
    summaryJa:
      '就労・配偶者・留学・家族滞在などの在留期間更新許可申請の審査期間予測。',
    queueBehaviorEn:
      'Extensions are highly backlog-elastic (correlation r = +0.940 nationally): ISA scales examiner capacity whenever intake climbs so cases clear within the statutory 2-month automatic extension grace period (特例期間). You may submit an extension up to 3 months before your Residence Card expiration date.',
    queueBehaviorJa:
      '在留期間更新は滞留量に応じて処理件数が連動する強い弾力性（全国相関係数 r = +0.940）を持ち、法定の特例期間（満了日から最大2か月）内に審査が完了するよう人員が調整されます。更新申請は在留期間満了日の3か月前から受付可能です。',
    feeRuleEn:
      'Post-October 1, 2026 Fee & Grace Period Rule: Extension approval fees moved to a tiered ¥10,000–¥75,000 schedule from October 2026 depending on permit duration and filing channel. Filing before expiry automatically grants up to a 2-month grace period (特例期間) while ISA reviews your renewal.',
    feeRuleJa:
      '2026年10月以降の手数料・特例期間ルール：在留期間更新の手数料は許可期間や申請方法に応じた段階制（1万円〜7.5万円）へ改定されました。在留期限内に申請すれば、審査結果が出るまで最大2か月間の特例期間が自動適用されます。',
    approvalContextEn:
      'Unlike Permanent Residence, Visa Extensions maintain a ~99.8% nationwide approval rate when applicants remain compliant with employment/activity rules and tax obligations.',
    approvalContextJa:
      '永住許可とは異なり、在留期間更新の全国許可率は約99.8%と非常に高く、活動実態と納税要件を満たしていれば原則として許可されます。',
    typicalApprovalRateEn: '~99.8% nationwide',
    typicalApprovalRateJa: '全国約99.8%',
  },
  'status-change': {
    slug: 'status-change',
    apiValue: 'status_change',
    titleEn: 'Change of Status of Residence',
    titleJa: '在留資格変更',
    shortLabelEn: 'Status Change',
    shortLabelJa: '在留資格変更',
    summaryEn:
      'Seasonal transition queue for Student → Work, Spouse, HSP, and Business Manager switches.',
    summaryJa:
      '留学から就労、配偶者、高度専門職、経営・管理などへの在留資格変更許可申請の審査予測。',
    queueBehaviorEn:
      'Status Changes show strong backlog elasticity (r = +0.717) paired with Japan’s sharpest fiscal-year seasonal spike: March throughput climbs to ~1.40× baseline as graduating students transition to Engineer/Humanities work visas. Filing before your current card expires triggers the same 2-month automatic grace period (特例期間).',
    queueBehaviorJa:
      '在留資格変更は滞留弾力性（r = +0.717）に加え、3月に平年比約1.40倍へ跳ね上がる強い季節ピーク（卒業生の就労ビザ切替など）が特徴です。在留期限前に申請すれば、更新と同様に最大2か月間の特例期間が適用されます。',
    feeRuleEn:
      'Post-October 1, 2026 Fee & Timing Rule: Change of Status approval fees follow Japan’s October 2026 tiered schedule (¥10,000–¥75,000). Note that you generally cannot begin work under your new status until the new residence card is issued, so March/April graduates should file as early as university graduation certificates allow.',
    feeRuleJa:
      '2026年10月以降の手数料・注意点：在留資格変更の手数料も2026年10月より段階制（1万円〜7.5万円）となりました。新しい在留カードが交付されるまで新資格での就労は原則開始できないため、3〜4月入社予定の方は卒業見込証明書等が揃い次第、早期申請することが重要です。',
    approvalContextEn:
      'Change of Status applications clear at ~99.2% nationwide, though transitions into Business Manager or non-aligned job categories may trigger additional employer/business-plan verification.',
    approvalContextJa:
      '在留資格変更の全国許可率は約99.2%と高水準ですが、経営・管理や職務関連性の審査が必要なケースでは追加資料を求められることがあります。',
    typicalApprovalRateEn: '~99.2% nationwide',
    typicalApprovalRateJa: '全国約99.2%',
  },
}

export function isValidOfficeLocationSlug(
  value: string
): value is OfficeLocationSlug {
  return (OFFICE_LOCATION_SLUGS as readonly string[]).includes(value)
}

export function isValidOfficeApplicationSlug(
  value: string
): value is OfficeApplicationSlug {
  return (OFFICE_APPLICATION_SLUGS as readonly string[]).includes(value)
}

export function getOfficePageData(
  locationSlug: string,
  applicationSlug: string
): { office: OfficeProfile; appType: ApplicationTypeProfile } | null {
  if (
    !isValidOfficeLocationSlug(locationSlug) ||
    !isValidOfficeApplicationSlug(applicationSlug)
  ) {
    return null
  }
  return {
    office: OFFICE_PROFILES[locationSlug],
    appType: APPLICATION_TYPE_PROFILES[applicationSlug],
  }
}

export function getAllOfficeStaticParams(): Array<{
  location: OfficeLocationSlug
  applicationType: OfficeApplicationSlug
}> {
  const params: Array<{
    location: OfficeLocationSlug
    applicationType: OfficeApplicationSlug
  }> = []
  for (const location of OFFICE_LOCATION_SLUGS) {
    for (const applicationType of OFFICE_APPLICATION_SLUGS) {
      params.push({ location, applicationType })
    }
  }
  return params
}

export function buildOfficePath(
  location: OfficeLocationSlug,
  applicationType: OfficeApplicationSlug,
  locale: SupportedLocale
): string {
  const prefix = locale === 'ja' ? '/ja' : ''
  return `${prefix}/offices/${location}/${applicationType}`
}

export function buildOfficeMetadata(
  office: OfficeProfile,
  appType: ApplicationTypeProfile,
  locale: SupportedLocale
): Metadata {
  const siteUrl = getSiteUrl()
  const enPath = buildOfficePath(office.slug, appType.slug, 'en')
  const jaPath = buildOfficePath(office.slug, appType.slug, 'ja')
  const canonicalPath = locale === 'ja' ? jaPath : enPath

  if (locale === 'ja') {
    const title = `${office.nameJa} ${appType.titleJa}の審査期間・待ち時間予測（2026–2027年最新e-Stat統計）`
    const description = `${office.bureauTitleJa}における${appType.titleJa}の最新審査期間予測・滞留状況・季節変動・2026年10月手数料改定情報を公式e-Stat統計（${ESTAT_DATASET_ID}）に基づき解説。${appType.slug === 'permanent-residence' ? `直近12か月永住許可率${office.prApprovalRate12m}%。` : ''}`
    return {
      title,
      description,
      alternates: {
        canonical: canonicalPath,
        languages: {
          en: `${siteUrl}${enPath}`,
          ja: `${siteUrl}${jaPath}`,
          'x-default': `${siteUrl}${enPath}`,
        },
      },
      openGraph: {
        title,
        description,
        url: `${siteUrl}${canonicalPath}`,
        siteName: SITE_NAME,
        locale: 'ja_JP',
        type: 'article',
      },
    }
  }

  const title = `${office.nameEn} ${appType.titleEn} Processing Time (2026–2027) — Live e-Stat Forecast`
  const description = `Live ${office.bureauTitleEn} ${appType.titleEn.toLowerCase()} processing time forecast, queue backlog ratio, seasonal patterns, and Oct 2026 fee rules powered by official Japan ISA e-Stat ${ESTAT_DATASET_ID} data.${appType.slug === 'permanent-residence' ? ` 12-month PR approval rate: ${office.prApprovalRate12m}%.` : ''}`

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
      languages: {
        en: `${siteUrl}${enPath}`,
        ja: `${siteUrl}${jaPath}`,
        'x-default': `${siteUrl}${enPath}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}${canonicalPath}`,
      siteName: SITE_NAME,
      locale: 'en_US',
      type: 'article',
    },
  }
}

export type OfficeFaqItem = {
  question: string
  answer: string
}

export function buildOfficeFaqs(
  office: OfficeProfile,
  appType: ApplicationTypeProfile,
  locale: SupportedLocale
): OfficeFaqItem[] {
  if (locale === 'ja') {
    const approvalAnswer =
      appType.slug === 'permanent-residence'
        ? `公式e-Stat統計（2025年10月〜2026年9月）によると、${office.bureauTitleJa}の永住許可率は${office.prApprovalRate12m}%です（全国平均は53.2%）。審査期間は直近の滞留規模（参考目安：${office.prBacklogRatioHint}）と月次処理件数の推移から算出しています。`
        : `${appType.titleJa}の全国許可率は${appType.typicalApprovalRateJa}と非常に高い水準です。${office.bureauTitleJa}でも滞留量に応じて処理体制が調整されますが、3月・6月の繁忙期は通常より数週間前後することがあります。`

    return [
      {
        question: `${office.nameJa}の${appType.titleJa}の審査期間はどのくらいかかりますか？`,
        answer: `${office.bureauTitleJa}の審査待ち期間は、最新のe-Stat月次統計（受付件数・処理件数・滞留数）をもとにライブ予測しています。${appType.slug === 'permanent-residence' ? `直近の滞留比率の目安は${office.prBacklogRatioHint}です。` : '通常は特例期間（満了後最大2か月）内に収まるよう処理されます。'}提出月別の詳細な見込みはインタラクティブ予測から確認できます。`,
      },
      {
        question: `${office.bureauTitleJa}の管轄エリアはどこですか？`,
        answer: `${office.bureauTitleJa}の主な管轄は「${office.prefecturesJa}」です。${office.hierarchyNoteJa ?? '管轄内の各出張所でも対象手続きの申請受付が行われています。'}`,
      },
      {
        question: `${office.nameJa}の${appType.shortLabelJa}の許可率や審査傾向はどうなっていますか？`,
        answer: approvalAnswer,
      },
      {
        question: `2026年10月以降の手数料改定は${appType.shortLabelJa}にどう影響しますか？`,
        answer: appType.feeRuleJa,
      },
    ]
  }

  const approvalAnswer =
    appType.slug === 'permanent-residence'
      ? `Based on official e-Stat 0003449073 monthly counts (Oct 2025 – Sep 2026), ${office.bureauTitleEn} recorded a ${office.prApprovalRate12m}% trailing 12-month PR approval rate versus the 53.2% national average. Backlog ratio stands around ${office.prBacklogRatioHint}, though actual clearance depends on your exact submission month and document completeness.`
      : `Nationwide ${appType.titleEn.toLowerCase()} approval rates remain very high (${appType.typicalApprovalRateEn}). At ${office.bureauTitleEn}, ISA dynamically scales processing throughput with intake so renewals and changes generally clear within the 2-month statutory grace period.`

  return [
    {
      question: `How long does ${office.nameEn} ${appType.titleEn} processing take in 2026–2027?`,
      answer: `${office.bureauTitleEn} turnaround is forecasted from official monthly e-Stat backlog and completion counts. ${appType.slug === 'permanent-residence' ? `Its benchmark PR backlog ratio sits around ${office.prBacklogRatioHint}.` : 'Because ISA scales capacity elastically for this category, most compliant applications clear within 1–2 months.'} Use the interactive forecast button above to select your exact submission month.`,
    },
    {
      question: `Which prefectures fall under ${office.bureauTitleEn}?`,
      answer: `${office.bureauTitleEn} covers ${office.prefecturesEn}. ${office.hierarchyNoteEn ?? 'Residents outside the main bureau city can often submit at regional branch offices within the jurisdiction.'}`,
    },
    {
      question: `What is the ${office.nameEn} ${appType.shortLabelEn} approval rate?`,
      answer: approvalAnswer,
    },
    {
      question: `How do the October 2026 Japan immigration fee changes affect ${appType.shortLabelEn}?`,
      answer: appType.feeRuleEn,
    },
  ]
}

export function buildOfficeStructuredData(
  office: OfficeProfile,
  appType: ApplicationTypeProfile,
  locale: SupportedLocale,
  siteUrl = getSiteUrl()
) {
  const normalizedUrl = getSiteUrl(siteUrl)
  const pageUrl = `${normalizedUrl}${buildOfficePath(office.slug, appType.slug, locale)}`
  const faqs = buildOfficeFaqs(office, appType, locale)
  const homeLabel = locale === 'ja' ? 'ホーム（日本語）' : SITE_NAME
  const homeUrl = locale === 'ja' ? `${normalizedUrl}/ja` : `${normalizedUrl}/`

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: homeLabel,
            item: homeUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: locale === 'ja' ? office.bureauTitleJa : office.bureauTitleEn,
            item: `${normalizedUrl}${buildOfficePath(office.slug, 'permanent-residence', locale)}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: locale === 'ja' ? appType.titleJa : appType.titleEn,
            item: pageUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
      {
        '@type': 'Dataset',
        name:
          locale === 'ja'
            ? `${office.bureauTitleJa} ${appType.titleJa} 月次処理統計（e-Stat ${ESTAT_DATASET_ID}）`
            : `${office.bureauTitleEn} ${appType.titleEn} Monthly Statistics (e-Stat ${ESTAT_DATASET_ID})`,
        description:
          locale === 'ja'
            ? `${office.bureauTitleJa}における${appType.titleJa}の公式月次受付・処理・許可統計データ。`
            : `Official monthly reception, processing, and approval counts for ${appType.titleEn} at ${office.bureauTitleEn} published by the Immigration Services Agency of Japan.`,
        url: pageUrl,
        identifier: `e-Stat-${ESTAT_DATASET_ID}-${office.slug}-${appType.slug}`,
        inLanguage: locale,
        isAccessibleForFree: true,
        creator: {
          '@type': 'GovernmentOrganization',
          name: 'Immigration Services Agency of Japan',
          url: 'https://www.moj.go.jp/isa/',
        },
      },
    ],
  }
}
