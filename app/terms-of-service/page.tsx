import type { Metadata } from 'next';
import LegalPolicyPage from '../components/LegalPolicyPage';

export const metadata: Metadata = { title: 'Terms of Service | Minutez Store', description: 'Read the terms for Minutez Store V2Ray plans and digital products.' };
export default function Page() { return <LegalPolicyPage slug="terms-of-service"/>; }
