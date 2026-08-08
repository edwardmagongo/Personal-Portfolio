import DiscernMatch1 from '../../assets/works/DiscernMatch1.jpg';
import QIANets1 from '../../assets/works/QIANets1.jpg';
import Medvice2 from '../../assets/works/Medvice2.jpg';
import LedgerAPI1 from '../../assets/works/LedgerAPI1.png';

export interface Work {
  title: string;
  image: string;
  span: string;
  aspect: string;
  url?: string;
}

export const WORKS: Work[] = [
  {
    title: 'Discern Match',
    image: DiscernMatch1,
    span: 'md:col-span-7',
    aspect: 'aspect-[16/10]',
    url: 'https://discernmatch.com',
  },
  {
    title: 'QIANets',
    image: QIANets1,
    span: 'md:col-span-5',
    aspect: 'aspect-[4/5]',
    url: 'https://neurips.cc/virtual/2024/98205',
  },
  {
    title: 'Medvice',
    image: Medvice2,
    span: 'md:col-span-7',
    aspect: 'aspect-[16/10]',
    url: 'https://docs.google.com/presentation/d/1QXucRuau1wYknruCtVuosFRUOjqRr5wQWOufbL7O0DU/edit?slide=id.p#slide=id.p',
  },
  {
    title: 'LedgerAPI',
    image: LedgerAPI1,
    span: 'md:col-span-5',
    aspect: 'aspect-[4/5]',
    url: 'https://github.com/edwardmagongo/LedgerAPI',
  },
];
