import type { CatalogPhoto } from '@/domain/catalog'

/** Photos are plain files in `public/`, so none of them is downloaded before it is shown. */
export const photoUrl = (photo: CatalogPhoto, size: 'full' | 'small' = 'full') =>
  `${import.meta.env.BASE_URL}photos/${size === 'small' ? photo.file.replace('/', '/small/') : photo.file}`
