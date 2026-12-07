const publicValue = (value: string | undefined) => value?.trim() || "";

export const siteContact = {
  email: publicValue(process.env.NEXT_PUBLIC_SUPPORT_EMAIL),
  phone: publicValue(process.env.NEXT_PUBLIC_SUPPORT_PHONE),
  whatsapp: publicValue(process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP),
  address: publicValue(process.env.NEXT_PUBLIC_OFFICE_ADDRESS),
  hours: publicValue(process.env.NEXT_PUBLIC_SUPPORT_HOURS),
  facebook: publicValue(process.env.NEXT_PUBLIC_FACEBOOK_URL),
  instagram: publicValue(process.env.NEXT_PUBLIC_INSTAGRAM_URL),
};
