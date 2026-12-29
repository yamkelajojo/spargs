import type { Metadata } from 'next'

import NxibaProductDetailClient from './NxibaProductDetailClient'



interface Props {

  params: Promise<{ slug: string }>

}



export async function generateMetadata({ params }: Props): Promise<Metadata> {

  const { slug } = await params

  return { title: `${slug.replace(/-/g, ' ')} — Nxiba` }

}



export default async function NxibaProductPage({ params }: Props) {

  const { slug } = await params

  return <NxibaProductDetailClient slug={slug} />

}

