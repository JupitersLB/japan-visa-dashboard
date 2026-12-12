import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
  buildOfficeMetadata,
  getAllOfficeStaticParams,
  getOfficePageData,
} from '@/app/_components/seo/officeContent'
import { OfficeLandingView } from '@/app/_components/seo/OfficeLandingView'

type OfficePageProps = {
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
}: OfficePageProps): Promise<Metadata> {
  const { location, applicationType } = await params
  const data = getOfficePageData(location, applicationType)
  if (!data) {
    return {
      title: 'Office Not Found',
      robots: { index: false, follow: false },
    }
  }
  return buildOfficeMetadata(data.office, data.appType, 'en')
}

export default async function OfficeVisaPage({ params }: OfficePageProps) {
  const { location, applicationType } = await params
  const data = getOfficePageData(location, applicationType)

  if (!data) {
    notFound()
  }

  return (
    <OfficeLandingView
      office={data.office}
      appType={data.appType}
      locale="en"
    />
  )
}
