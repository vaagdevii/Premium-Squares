export interface StoredImage {
  /** Empty when there is no image. */
  url: string;
  /** Identifies the stored file so it can be deleted. */
  publicId: string;
}

export interface Founder {
  name: string;
  role: string;
  message: string;
  photo: StoredImage;
}

export interface Partner {
  name: string;
  logo: StoredImage;
  /** Optional. When present the logo links to it. */
  website: string;
}

/** Content of the public site that is edited in the admin portal. */
export interface SiteContent {
  founder: Founder;
  partners: Partner[];
  /** Digits only, with the country code. Empty until configured. */
  whatsappNumber: string;
}

export const EMPTY_IMAGE: StoredImage = { url: '', publicId: '' };

export const EMPTY_SITE: SiteContent = {
  founder: { name: '', role: '', message: '', photo: EMPTY_IMAGE },
  partners: [],
  whatsappNumber: ''
};
