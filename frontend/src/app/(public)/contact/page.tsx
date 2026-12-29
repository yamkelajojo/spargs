import type { Metadata } from 'next'

import ContactClient from './ContactClient'



export const metadata: Metadata = {

  title: 'Contact Spargs',

  description: 'Get in touch with the Spargs team in Kokstad.',

}



export default function ContactPage() {

  return <ContactClient />

}

