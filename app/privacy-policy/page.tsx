import type { Metadata } from 'next';
import LegalPolicyPage from '../components/LegalPolicyPage';

export const metadata: Metadata = { title: 'Privacy Policy | Minutez Store', description: 'Learn how Minutez Store uses account, order, payment, and support information.' };
export default function Page() { return <LegalPolicyPage slug="privacy-policy"/>; }
