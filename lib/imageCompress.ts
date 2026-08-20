type KompresAyarlari = {
  maxGenislik?: number;
  maxYukseklik?: number;
  kalite?: number;
  ciktiFormati?: 'image/jpeg' | 'image/webp';
};

const varsayilanAyarlar: KompresAyarlari = {
  maxGenislik: 1200,
  maxYukseklik: 1200,
  kalite: 0.8,
  ciktiFormati: 'image/jpeg',
};

export async function resimKompres(
  dosya: File,
  ayarlar: KompresAyarlari = {}
): Promise<File> {
  const config = { ...varsayilanAyarlar, ...ayarlar };

  if (!dosya.type.startsWith('image/')) {
    throw new Error('Dosya bir resim değil');
  }

  const orijinalBoyut = dosya.size;
  const esikBoyut = 200 * 1024;

  if (orijinalBoyut < esikBoyut) {
    return dosya;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(dosya);

    img.onload = () => {
      URL.revokeObjectURL(url);

      let { naturalWidth: genislik, naturalHeight: yukseklik } = img;

      if (genislik > config.maxGenislik!) {
        yukseklik = Math.round((yukseklik * config.maxGenislik!) / genislik);
        genislik = config.maxGenislik!;
      }

      if (yukseklik > config.maxYukseklik!) {
        genislik = Math.round((genislik * config.maxYukseklik!) / yukseklik);
        yukseklik = config.maxYukseklik!;
      }

      const canvas = document.createElement('canvas');
      canvas.width = genislik;
      canvas.height = yukseklik;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context oluşturulamadı'));
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, genislik, yukseklik);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Sıkıştırma başarısız'));
            return;
          }

          const uzanti = config.ciktiFormati === 'image/webp' ? 'webp' : 'jpg';
          const dosyaAdi = dosya.name.replace(/\.[^/.]+$/, '') + `.${uzanti}`;
          const sikistirilmis = new File([blob], dosyaAdi, {
            type: config.ciktiFormati,
            lastModified: Date.now(),
          });

          resolve(sikistirilmis);
        },
        config.ciktiFormati,
        config.kalite
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Resim yüklenemedi'));
    };

    img.src = url;
  });
}

export function logoIcinAyarlar(): KompresAyarlari {
  return {
    maxGenislik: 800,
    maxYukseklik: 800,
    kalite: 0.85,
    ciktiFormati: 'image/jpeg',
  };
}

export function urunResmiIcinAyarlar(): KompresAyarlari {
  return {
    maxGenislik: 1200,
    maxYukseklik: 1200,
    kalite: 0.8,
    ciktiFormati: 'image/jpeg',
  };
}
