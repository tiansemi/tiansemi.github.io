export function contactUrl(text) {
  return 'https://wa.me/2250777366687?' + new URLSearchParams({ text });
}
export function inscriptionUrl({ name, email, whatsapp }) {
  const text = [
    'Bonjour TianSemi, je souhaite m’inscrire à l’espace membre.',
    'Nom : ' + name.trim(),
    'E-mail : ' + email.trim(),
    'WhatsApp : ' + whatsapp.trim(),
    'Je souhaite payer mon inscription par Wave. Merci de me communiquer le montant et les instructions de paiement.',
  ].join('\n');
  return contactUrl(text);
}
