export type LegalPolicy = {
  title: string;
  summary: string;
  sections: { heading: string; paragraphs?: string[]; bullets?: string[] }[];
};

export const legalPolicies: Record<string, LegalPolicy> = {
  'privacy-policy': {
    title: 'Privacy Policy',
    summary: 'This policy explains how Minutez Store handles information when you browse the store, create an account, place an order, or contact support.',
    sections: [
      { heading: 'Information we collect', paragraphs: ['We collect information you provide or generate while using the store, including account profile details such as your name and email address, order selections and status, payment references, and messages sent to customer support.', 'When you submit a payment slip or receipt for a manually reviewed order, it may contain transaction details needed to match your payment to your order. Please avoid including unrelated personal or financial information in uploaded files.'] },
      { heading: 'How we use information', paragraphs: ['We use account and order information to create and manage your account, confirm manual bank-transfer, eZ Cash, or other supported payments, provision V2Ray services or digital products, deliver gift-card codes or store credit, and respond to support requests.', 'Payment proof and payment references are handled for order verification, billing support, and resolving disputes. Minutez Store does not request your bank password, card PIN, or one-time banking code.'] },
      { heading: 'Service and network information', paragraphs: ['V2Ray connection routing, speed, and reliability can depend on your device, carrier package, location, and current network conditions. A support request may include details you choose to share about your device or connection so we can help troubleshoot.'] },
      { heading: 'Access, retention, and protection', paragraphs: ['We retain account, order, and support records for as long as needed to operate the store, review payments, provide purchased services, and handle support or accounting needs. Access to submitted order records and payment proof is limited to people who need it to review and fulfill the order. No online service can guarantee absolute security, so please keep your sign-in details private.'] },
      { heading: 'Your choices and contact', paragraphs: ['You can review or update available profile details from your account. To ask about access, correction, or deletion of information, contact Minutez Store through the support options shown on the website and include the relevant order reference when applicable. Some order records may need to be retained to document a completed payment or fulfill a service.'] },
    ],
  },
  'terms-of-service': {
    title: 'Terms of Service',
    summary: 'These terms apply when you use Minutez Store, including V2Ray connection packages, store credit, gift cards, and other digital products.',
    sections: [
      { heading: 'Accounts and orders', paragraphs: ['Keep your account information accurate and protect your password and sign-in links. You are responsible for activity carried out through your account. Orders may require manual payment review; submitting a receipt does not mean an order is approved or a service is active.', 'A digital service, gift-card code, or store credit is delivered or applied after the order has been checked and approved. Follow the delivery or redemption instructions shown in your account.'] },
      { heading: 'Acceptable use', paragraphs: ['Use purchased services and digital items lawfully and in line with the selected carrier package and product description. Do not use the store or a connection service to attack networks, distribute malware, commit fraud, interfere with other users, or evade a provider’s controls in a way that violates applicable terms or law.', 'Do not share, transfer, or resell account access, configurations, gift-card codes, or other digital items where the product terms restrict that use. Do not attempt to bypass access controls or disrupt store operations.'] },
      { heading: 'Compatibility and performance', paragraphs: ['Compatibility, routing, speeds, and availability can vary with your carrier package, device, client application, location, and network conditions. Examples and expected performance on the website are guidance, not a guarantee that every device or network will behave identically. Check package requirements before ordering and contact support if you are unsure.'] },
      { heading: 'Prices, availability, and changes', paragraphs: ['Prices are displayed in the selected currency where available; checkout charges are shown before submission. Product names, supported packages, pricing, features, and availability may change as carriers or service conditions change. Updates apply prospectively, and an existing order remains subject to the details confirmed for that order unless we contact you about a fulfillment issue.'] },
      { heading: 'Suspension and support', paragraphs: ['We may pause an order or restrict access while investigating suspected payment fraud, account compromise, abuse, or a technical issue. We will use reasonable efforts to explain an action and help resolve account or order problems through the listed support channels.'] },
    ],
  },
  'cookie-policy': {
    title: 'Cookie Policy',
    summary: 'Minutez Store uses browser storage and, where needed, cookies to keep the storefront, account, and your preferences working.',
    sections: [
      { heading: 'Storage used by the storefront', paragraphs: ['The site may use cookies, local storage, or session storage for essential functions such as keeping you signed in, protecting account actions, remembering display preferences, and preserving cart or checkout state while you use the store.', 'Preference storage can remember your dark or light theme and LKR or USD display selection. Some account and checkout state is temporary and may be removed when you sign out or close your browser.'] },
      { heading: 'Why it is used', bullets: ['Maintain authentication and secure account sessions.', 'Remember theme, currency, and other storefront preferences.', 'Keep cart, checkout, and navigation interactions consistent between pages.', 'Help diagnose errors that prevent the store from functioning correctly.'] },
      { heading: 'Managing browser storage', paragraphs: ['You can manage or clear cookies and site data through your browser settings. Browser controls vary by browser and device; look for privacy, cookies, or site data settings for this website.', 'Clearing site data may sign you out and reset saved choices such as theme mode, currency, or cart state. Essential storage may be set again the next time you sign in or use checkout.'] },
      { heading: 'Third-party services', paragraphs: ['If you follow an external payment, social, or support link, that service may set its own cookies or use its own storage under its privacy and cookie policies. Those external practices are controlled by the provider, not Minutez Store.'] },
    ],
  },
  'refund-policy': {
    title: 'Refund Policy',
    summary: 'Because Minutez Store sells digital services and products, we review refund requests in light of payment status and whether the item has been delivered, activated, or credited.',
    sections: [
      { heading: 'Before an order is approved', paragraphs: ['A submitted payment slip is reviewed before a V2Ray configuration, gift-card code, or store credit is issued. If you paid but the order is still awaiting review, contact support with your order ID and payment reference so we can check it. Do not submit a second payment unless support confirms that it is needed.'] },
      { heading: 'After delivery or activation', paragraphs: ['Once a V2Ray plan has been provisioned or activated, store credit has been added to a wallet, or a gift-card code has been issued, the digital order is generally not refundable. Gift-card codes and store credit that have been redeemed, transferred, or spent cannot normally be reversed.'] },
      { heading: 'Store-side fulfillment or billing errors', paragraphs: ['If an unresolved fulfillment or billing error occurred on the store’s side—for example, an approved payment was charged incorrectly or the purchased digital item was not delivered—contact support for a review. If we confirm an error, we will work with you on an appropriate correction, replacement, or refund where applicable.'] },
      { heading: 'How to request a review', paragraphs: ['Contact Minutez Store support with your order ID, account email, payment method, payment reference, and a short description of the issue. Include a clear payment receipt if relevant, but do not send passwords, PINs, or one-time codes. We may ask for additional information needed to verify the order.'] },
      { heading: 'Payment review and timing', paragraphs: ['Orders paid by bank transfer or other manually reviewed methods remain pending until the payment is verified. Review times can vary based on the payment provider and the information supplied. The account order page is the best place to check the current status or read a request for more information.'] },
    ],
  },
};
