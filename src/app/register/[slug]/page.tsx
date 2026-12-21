import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import BrahmaputraWinterCarnivalSection from '@/components/BrahmaputraWinterCarnivalSection'
import {
  BWC_EVENT_DESCRIPTIONS,
  BWC_LABELS,
  BWC_REG_SLUGS,
  BWC_SLUG_TO_TYPE,
} from '@/lib/bwc-events'

export function generateStaticParams() {
  return Object.values(BWC_REG_SLUGS).map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const regType = BWC_SLUG_TO_TYPE[slug]
  if (!regType) {
    return { title: 'Registration Not Found · City Mela' }
  }
  const label = BWC_LABELS[regType]
  return {
    title: `${label} Registration · Brahmaputra Winter Carnival`,
    description: BWC_EVENT_DESCRIPTIONS[regType],
    openGraph: {
      title: `${label} Registration · Brahmaputra Winter Carnival`,
      description: BWC_EVENT_DESCRIPTIONS[regType],
      url: `https://www.citymela.space/register/${slug}`,
    },
  }
}

const VALID_STALL_SIZES = ['5×10 ft', '10×10 ft', 'Brand activation'] as const
type ValidStallSize = (typeof VALID_STALL_SIZES)[number]

export default async function EventRegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ size?: string }>
}) {
  const { slug } = await params
  const regType = BWC_SLUG_TO_TYPE[slug]
  if (!regType) {
    notFound()
  }

  const resolvedSearch = await searchParams
  const initialStallSize = VALID_STALL_SIZES.includes(
    resolvedSearch?.size as ValidStallSize
  )
    ? (resolvedSearch.size as ValidStallSize)
    : undefined

  return (
    <BrahmaputraWinterCarnivalSection
      standaloneFormType={regType}
      initialStallSize={initialStallSize}
    />
  )
}
