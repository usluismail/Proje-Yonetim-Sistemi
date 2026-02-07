# Proje Yönetim Sistemi (Project Management System)

Bu proje, öğrencilerin proje başvurularını yönetebileceği, projeleri görüntüleyebileceği ve yöneticilerin de bu süreçleri takip edebileceği kapsamlı bir web uygulamasıdır. Hem frontend hem de backend tarafında modern teknolojiler kullanarak geliştirdim.

## 🚀 Proje Hakkında

Temel amacım, proje seçim ve başvuru süreçlerini dijitalleştirerek daha düzenli hale getirmekti. Sistemde iki temel rol bulunuyor: Öğrenci ve Yönetici (Admin). Öğrenciler sisteme kayıt olup giriş yaptıktan sonra açık olan projeleri inceleyip başvuru yapabiliyorlar. Ayrıca kendi yeteneklerini (teknolojilerini) profillerine ekleyebiliyorlar.

## 🛠️ Kullanılan Teknolojiler

Bu projeyi iki ana parçada geliştirdim:

### Backend (LabProje)
- **.NET 8 Web API:** Servisleri ve iş mantığını burada kurguladım.
- **Entity Framework Core:** Veritabanı işlemleri ve ORM yapısı için.
- **SQL Server:** Verilerin tutulduğu veritabanı.
- **JWT (JSON Web Token):** Güvenli kimlik doğrulama işlemi için.

### Frontend (ArayuzProje)
- **React & TypeScript:** Modern ve tip güvenli bir arayüz geliştirmek için.
- **Vite:** Hızlı geliştirme ve build süreçleri için altyapı.
- **Tailwind CSS:** Hızlı ve esnek stilimlendirme için.
- **Axios:** API isteklerini yönetmek için.
- **React Router:** Sayfa yönlendirmeleri için.

## ✨ Öne Çıkan Özellikler

- **Kullanıcı İşlemleri:** Kayıt olma (Register) ve Giriş yapma (Login) ekranları.
- **Proje Listeleme:** Mevcut projelerin listelenmesi, detaylarının görüntülenmesi.
- **Başvuru Yönetimi:** Öğrencilerin projelere başvurabilmesi ve başvurularının durumunu (Onaylandı, Bekliyor, Reddedildi) takip edebilmesi.
- **Yetenek Ekleme:** Öğrencilerin bildikleri teknolojileri profillerine ekleyebilmesi.
- **Admin Paneli:** Projelerin eklenmesi ve başvuruların yönetilmesi.

## 📂 Kurulum

Projeyi yerel ortamda çalıştırmak isterseniz:

1.  **Backend:** `LabProje/ProjectManagement.Api` klasörüne gidip `appsettings.json` içerisindeki Connection String'i kendi veritabanınıza göre düzenleyin ve projeyi ayağa kaldırın (`dotnet run`).
2.  **Frontend:** `ArayuzProje/project-management-system` klasörüne gidin. Önce paketleri yükleyin (`npm install`), ardından projeyi başlatın (`npm run dev`).

Geliştirme sürecinde temiz kod prensiplerine ve modüler bir yapı kurmaya özen gösterdim. Herhangi bir sorunuz olursa sormaktan çekinmeyin!
