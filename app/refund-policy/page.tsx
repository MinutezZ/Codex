import type { Metadata } from 'next';
import LegalPolicyPage from '../components/LegalPolicyPage';

export const metadata: Metadata = { title: 'Refund Policy | Minutez Store', description: 'Review Minutez Store’s policy for digital product and service refund requests.' };
export default function Page() { return <LegalPolicyPage slug="refund-policy"/>; }
