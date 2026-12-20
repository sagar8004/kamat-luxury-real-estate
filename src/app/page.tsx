import type { Metadata } from 'next';
import { HomePage } from '../views/HomePage';

export const metadata: Metadata = {
  title: 'Kamat Realty | Apartments, Luxury Villas & Commercial Spaces in Goa',
  description:
    'Panaji-based developer with a 45+ year group legacy. Explore RERA-registered 2, 3 & 4 BHK apartments, premium villas and commercial spaces in Panaji, Porvorim, Socorro and Mapusa.',
  openGraph: {
    title: 'Kamat Realty | Apartments, Luxury Villas & Commercial Spaces in Goa',
    description:
      'Panaji-based developer with a 45+ year group legacy. Explore RERA-registered 2, 3 & 4 BHK apartments, premium villas and commercial spaces in Panaji, Porvorim, Socorro and Mapusa.',
    url: 'https://kamatrealty.com',
  },
};

export default function Page() {
  return <HomePage />;
}
