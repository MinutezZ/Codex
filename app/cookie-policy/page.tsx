import type { Metadata } from 'next';
import LegalPolicyPage from '../components/LegalPolicyPage';

export const metadata: Metadata = { title: 'Cookie Policy | Minutez Store', description: 'Learn how Minutez Store uses browser storage and cookies.' };
export default function Page() { return <LegalPolicyPage slug="cookie-policy"/>; }
