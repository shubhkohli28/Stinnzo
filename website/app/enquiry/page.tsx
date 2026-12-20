import type { Metadata } from 'next';
import EnquiryStudio from '../../components/enquiry-studio';

export const metadata: Metadata = {
  title: 'Enquiry | STINNZO',
  description: 'Submit a Brands Enquiry, OEM/ODM brief, or General Query and browse common Stinnzo FAQs.',
};

export default function EnquiryPage() {
  return (
    <div id="top" className="min-h-screen bg-transparent text-white">
      <EnquiryStudio />
    </div>
  );
}
