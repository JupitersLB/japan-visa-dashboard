import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
  buildOfficeMetadata,
  getAllOfficeStaticParams,
  getOfficePageData,
} from '@/app/_components/seo/officeContent'
import { OfficeLandingView } from '@/app/_components/seo/OfficeLandingView'

type JapaneseOfficePageProps = {
  params: Promise<{
    location: string
    applicationType: string
  }>
}

export function generateStaticParams() {
  return getAllOfficeStaticParams()
}

export async function generateMetadata({
  params,
}: JapaneseOfficePageProps): Promise<Metadata> {
  const { location, applicationType } = await params
  const data = getOfficePageData(location, applicationType)
  if (!data) {
    return {
      title: 'ページが見つかりません',
      robots: { index: false, follow: false },
    }
  }
  return buildOfficeMetadata(data.office, data.appType, 'ja')
}

export default async function JapaneseOfficeVisaPage({
  params,
}: JapaneseOfficePageProps) {
  const { location, applicationType } = await params
  const data = getOfficePageData(location, applicationType)

  if (!data) {
    notFound()
  }

  return (
    <OfficeLandingView
      office={data.office}
      appType={data.appType}
      locale="ja"
    />
  )
}
