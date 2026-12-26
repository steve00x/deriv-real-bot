import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TAPA', short_name: 'TAPA', start_url: '/', display: 'standalone', background_color: '#17191C', theme_color: '#121212',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
