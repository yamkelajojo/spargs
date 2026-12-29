import type { MetadataRoute } from 'next'



export default function manifest(): MetadataRoute.Manifest {

  return {

    name: 'Spargs',

    short_name: 'Spargs',

    description: 'Groceries, Nxiba clothing and Spargs Fuel.',

    start_url: '/',

    display: 'standalone',

    background_color: '#F8FAFC',

    theme_color: '#002B5C',

    icons: [

      { src: '/icon.png', sizes: '512x512', type: 'image/png' },

      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },

    ],

  }

}

