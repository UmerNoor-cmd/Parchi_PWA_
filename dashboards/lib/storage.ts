import { supabase } from './supabase'

export class SupabaseStorageService {
  private static BUCKET_NAME = 'merchant-assets'

  /**
   * Upload offer image to Supabase Storage
   * Returns the public URL of the uploaded image
   */
  static async uploadOfferImage(file: File, offerTitle: string): Promise<string> {
    try {
      // Create a clean filename from offer title
      const cleanName = offerTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'offer'
      const timestamp = Date.now()
      const extension = (file.name.split('.').pop() || 'jpg').toLowerCase()
      const filePath = `offers/${cleanName}-${timestamp}.${extension}`

      // Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      // Get public URL
      const { data } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath)

      return data.publicUrl
    } catch (e) {
      console.error('Failed to upload offer image:', e)
      throw new Error('Failed to upload offer image')
    }
  }

  /**
   * Upload corporate logo to Supabase Storage
   * Returns the public URL of the uploaded image
   */
  static async uploadCorporateLogo(file: File, businessName: string): Promise<string> {
    try {
      // Create a clean filename from business name
      const cleanName = businessName.toLowerCase().replace(/[^a-z0-9]/g, '-')
      const timestamp = Date.now()
      const extension = file.name.split('.').pop()
      const filePath = `logos/${cleanName}-${timestamp}.${extension}`

      // Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      // Get public URL
      const { data } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath)

      return data.publicUrl
    } catch (e) {
      console.error('Failed to upload logo:', e)
      throw new Error('Failed to upload logo image')
    }
  }
  static async uploadCorporateBanner(file: File, businessName: string): Promise<string> {
    try {
      // Create a clean filename from business name
      const cleanName = businessName.toLowerCase().replace(/[^a-z0-9]/g, '-')
      const timestamp = Date.now()
      const extension = file.name.split('.').pop()
      const filePath = `banners/${cleanName}-${timestamp}.${extension}`

      // Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      // Get public URL
      const { data } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath)

      return data.publicUrl
    } catch (e) {
      console.error('Failed to upload banner:', e)
      throw new Error('Failed to upload banner image')
    }
  }

  static async uploadNotificationImage(file: File): Promise<string> {
    try {
      const timestamp = Date.now()
      const extension = file.name.split('.').pop()
      const filePath = `notifications/notification-${timestamp}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      const { data } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath)

      return data.publicUrl
    } catch (e) {
      console.error('Failed to upload notification image:', e)
      throw new Error('Failed to upload notification image')
    }
  }

  static async uploadEventImage(file: File): Promise<string> {
    try {
      const timestamp = Date.now()
      const extension = (file.name.split('.').pop() || 'jpg').toLowerCase()
      const filePath = `events/event-${timestamp}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      const { data } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath)

      return data.publicUrl
    } catch (e) {
      console.error('Failed to upload event image:', e)
      throw new Error('Failed to upload event image')
    }
  }

  static async uploadAdImage(file: File): Promise<string> {
    try {
      const timestamp = Date.now()
      const extension = (file.name.split('.').pop() || 'jpg').toLowerCase()
      const filePath = `ads/ad-${timestamp}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      const { data } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath)

      return data.publicUrl
    } catch (e) {
      console.error('Failed to upload ad image:', e)
      throw new Error('Failed to upload ad image')
    }
  }

  /** PARCH-7: mp4 for a video ad slide. Size/codec are checked before this. */
  static async uploadAdVideo(file: File): Promise<string> {
    const filePath = `ads/videos/ad-${Date.now()}.mp4`
    const { error } = await supabase.storage.from(this.BUCKET_NAME).upload(filePath, file, {
      // Ads are replaced by uploading a new file, never overwritten in place.
      cacheControl: '31536000',
      contentType: 'video/mp4',
      upsert: false,
    })
    if (error) {
      console.error('Failed to upload ad video:', error)
      throw new Error(`Failed to upload video: ${error.message}`)
    }
    return supabase.storage.from(this.BUCKET_NAME).getPublicUrl(filePath).data.publicUrl
  }

  /** Poster frame grabbed from a video ad in the browser. */
  static async uploadAdPoster(blob: Blob): Promise<string> {
    const filePath = `ads/ad-poster-${Date.now()}.jpg`
    const { error } = await supabase.storage.from(this.BUCKET_NAME).upload(filePath, blob, {
      cacheControl: '31536000',
      contentType: 'image/jpeg',
      upsert: false,
    })
    if (error) {
      console.error('Failed to upload ad poster:', error)
      throw new Error('Failed to upload poster')
    }
    return supabase.storage.from(this.BUCKET_NAME).getPublicUrl(filePath).data.publicUrl
  }
}
