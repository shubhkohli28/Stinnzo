import type { Metadata } from 'next';
import Link from 'next/link';
import BrandLogo from '../brand-logo';
import EnquiryStudio from '../../components/enquiry-studio';
import styles from '../landing.module.css';

export const metadata: Metadata = {
  title: 'Enquiry | STINNZO',
  description: 'Submit a Brands Enquiry, OEM/ODM brief, or General Query and browse common Stinnzo FAQs.',
};

export default function EnquiryPage() {
  return (
    <div id="top" className={styles.landingRoot}>
      <EnquiryStudio />

      <footer className={styles.footer}>
        <Link href="/?home=1" className="brand" aria-label="Stinnzo home">
          <BrandLogo />
        </Link>
        <span className={styles.footerMeta}>BRANDS · OEM / ODM · GENERAL ENQUIRY</span>
        <a href="#top" className={styles.footerTop}>BACK TO TOP ↑</a>
      </footer>
    </div>
  );
}
