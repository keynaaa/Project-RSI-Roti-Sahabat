USE RotiSahabat;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- 1. Pastikan Kategori Lengkap
IF NOT EXISTS (SELECT 1 FROM dbo.KATEGORI WHERE Nama_Kategori = 'Bolen')
    INSERT INTO dbo.KATEGORI (Nama_Kategori, Deskripsi) VALUES ('Bolen', 'Aneka bolen panggang pisang & keju');

-- 2. Pastikan Persediaan untuk Varian 2 (Brownies)
IF NOT EXISTS (SELECT 1 FROM dbo.PERSEDIAAN WHERE Id_Varian = 2)
BEGIN
    INSERT INTO dbo.PERSEDIAAN (Id_Gudang, Id_Varian, Jumlah_Stok, Stok_Tersedia, Stok_Minimum, Stok_Maksimal)
    VALUES (1, 2, 35, 35, 5, 100);
END
ELSE
BEGIN
    UPDATE dbo.PERSEDIAAN SET Stok_Tersedia = 35, Jumlah_Stok = 35 WHERE Id_Varian = 2;
END

-- Pastikan Persediaan untuk Varian 1 (Roti Cokelat)
IF NOT EXISTS (SELECT 1 FROM dbo.PERSEDIAAN WHERE Id_Varian = 1)
BEGIN
    INSERT INTO dbo.PERSEDIAAN (Id_Gudang, Id_Varian, Jumlah_Stok, Stok_Tersedia, Stok_Minimum, Stok_Maksimal)
    VALUES (1, 1, 50, 50, 10, 100);
END
ELSE
BEGIN
    UPDATE dbo.PERSEDIAAN SET Stok_Tersedia = 50, Jumlah_Stok = 50 WHERE Id_Varian = 1;
END
GO

-- 3. Tambahkan Produk-Produk Tambahan jika belum ada
-- Roti Keju Spesial
IF NOT EXISTS (SELECT 1 FROM dbo.PRODUK WHERE Nama_Produk = 'Roti Keju Spesial')
BEGIN
    INSERT INTO dbo.PRODUK (Id_Kategori, Kode_Produk, Nama_Produk, Deskripsi_Produk, Jenis_Produk, Berat_Produk, Status_Produk)
    VALUES (1, 'PRD-ROTI02', 'Roti Keju Spesial', 'Roti lembut dengan parutan keju cheddar melimpah dan gurih', 'Makanan', 85, 'Aktif');
    
    DECLARE @idPrd INT = SCOPE_IDENTITY();
    INSERT INTO dbo.VARIAN_PRODUK (Id_Produk, Kode_Varian, Nama_Varian, Status_Aktif)
    VALUES (@idPrd, 'VRN-ROTI02', 'Satuan', 1);
    
    DECLARE @idVrn INT = SCOPE_IDENTITY();
    INSERT INTO dbo.HARGA_PRODUK (Id_Varian, Harga_Jual, Tanggal_Dibuat)
    VALUES (@idVrn, 16000, CAST(GETDATE() AS DATE));
    
    INSERT INTO dbo.PERSEDIAAN (Id_Gudang, Id_Varian, Jumlah_Stok, Stok_Tersedia, Stok_Minimum, Stok_Maksimal)
    VALUES (1, @idVrn, 40, 40, 10, 100);
END

-- Roti Sobek Susu
IF NOT EXISTS (SELECT 1 FROM dbo.PRODUK WHERE Nama_Produk = 'Roti Sobek Susu')
BEGIN
    INSERT INTO dbo.PRODUK (Id_Kategori, Kode_Produk, Nama_Produk, Deskripsi_Produk, Jenis_Produk, Berat_Produk, Status_Produk)
    VALUES (1, 'PRD-ROTI03', 'Roti Sobek Susu', 'Roti sobek lembut isi krim susu manis cocok untuk keluarga', 'Makanan', 200, 'Aktif');
    
    DECLARE @idPrd3 INT = SCOPE_IDENTITY();
    INSERT INTO dbo.VARIAN_PRODUK (Id_Produk, Kode_Varian, Nama_Varian, Status_Aktif)
    VALUES (@idPrd3, 'VRN-ROTI03', 'Satuan', 1);
    
    DECLARE @idVrn3 INT = SCOPE_IDENTITY();
    INSERT INTO dbo.HARGA_PRODUK (Id_Varian, Harga_Jual, Tanggal_Dibuat)
    VALUES (@idVrn3, 22000, CAST(GETDATE() AS DATE));
    
    INSERT INTO dbo.PERSEDIAAN (Id_Gudang, Id_Varian, Jumlah_Stok, Stok_Tersedia, Stok_Minimum, Stok_Maksimal)
    VALUES (1, @idVrn3, 30, 30, 5, 80);
END

-- Bolu Gulung Pandan
IF NOT EXISTS (SELECT 1 FROM dbo.PRODUK WHERE Nama_Produk = 'Bolu Gulung Pandan')
BEGIN
    DECLARE @idKatBolu INT = (SELECT TOP 1 Id_Kategori FROM dbo.KATEGORI WHERE Nama_Kategori = 'Bolu');
    IF @idKatBolu IS NULL SET @idKatBolu = 1;

    INSERT INTO dbo.PRODUK (Id_Kategori, Kode_Produk, Nama_Produk, Deskripsi_Produk, Jenis_Produk, Berat_Produk, Status_Produk)
    VALUES (@idKatBolu, 'PRD-BOLU01', 'Bolu Gulung Pandan', 'Bolu aroma pandan suji asli isi selai srikaya lembut', 'Makanan', 350, 'Aktif');
    
    DECLARE @idPrd4 INT = SCOPE_IDENTITY();
    INSERT INTO dbo.VARIAN_PRODUK (Id_Produk, Kode_Varian, Nama_Varian, Status_Aktif)
    VALUES (@idPrd4, 'VRN-BOLU01', 'Loyang', 1);
    
    DECLARE @idVrn4 INT = SCOPE_IDENTITY();
    INSERT INTO dbo.HARGA_PRODUK (Id_Varian, Harga_Jual, Tanggal_Dibuat)
    VALUES (@idVrn4, 38000, CAST(GETDATE() AS DATE));
    
    INSERT INTO dbo.PERSEDIAAN (Id_Gudang, Id_Varian, Jumlah_Stok, Stok_Tersedia, Stok_Minimum, Stok_Maksimal)
    VALUES (1, @idVrn4, 25, 25, 5, 50);
END

-- Nastar Wisman Klasik
IF NOT EXISTS (SELECT 1 FROM dbo.PRODUK WHERE Nama_Produk = 'Nastar Wisman Klasik')
BEGIN
    DECLARE @idKatKue INT = (SELECT TOP 1 Id_Kategori FROM dbo.KATEGORI WHERE Nama_Kategori = 'Kue Kering');
    IF @idKatKue IS NULL SET @idKatKue = 2;

    INSERT INTO dbo.PRODUK (Id_Kategori, Kode_Produk, Nama_Produk, Deskripsi_Produk, Jenis_Produk, Berat_Produk, Status_Produk)
    VALUES (@idKatKue, 'PRD-KUE01', 'Nastar Wisman Klasik', 'Nastar lumer di mulut dengan butter wisman dan selai nanas asli', 'Makanan', 450, 'Aktif');
    
    DECLARE @idPrd5 INT = SCOPE_IDENTITY();
    INSERT INTO dbo.VARIAN_PRODUK (Id_Produk, Kode_Varian, Nama_Varian, Status_Aktif)
    VALUES (@idPrd5, 'VRN-KUE01', 'Toples', 1);
    
    DECLARE @idVrn5 INT = SCOPE_IDENTITY();
    INSERT INTO dbo.HARGA_PRODUK (Id_Varian, Harga_Jual, Tanggal_Dibuat)
    VALUES (@idVrn5, 65000, CAST(GETDATE() AS DATE));
    
    INSERT INTO dbo.PERSEDIAAN (Id_Gudang, Id_Varian, Jumlah_Stok, Stok_Tersedia, Stok_Minimum, Stok_Maksimal)
    VALUES (1, @idVrn5, 30, 30, 5, 60);
END

-- Bolen Pisang Cokelat
IF NOT EXISTS (SELECT 1 FROM dbo.PRODUK WHERE Nama_Produk = 'Bolen Pisang Cokelat')
BEGIN
    DECLARE @idKatBolen INT = (SELECT TOP 1 Id_Kategori FROM dbo.KATEGORI WHERE Nama_Kategori = 'Bolen');
    IF @idKatBolen IS NULL SET @idKatBolen = 1;

    INSERT INTO dbo.PRODUK (Id_Kategori, Kode_Produk, Nama_Produk, Deskripsi_Produk, Jenis_Produk, Berat_Produk, Status_Produk)
    VALUES (@idKatBolen, 'PRD-BLN01', 'Bolen Pisang Cokelat', 'Pastry renyah berlapis dengan isian pisang raja manis dan cokelat lumer', 'Makanan', 300, 'Aktif');
    
    DECLARE @idPrd6 INT = SCOPE_IDENTITY();
    INSERT INTO dbo.VARIAN_PRODUK (Id_Produk, Kode_Varian, Nama_Varian, Status_Aktif)
    VALUES (@idPrd6, 'VRN-BLN01', 'Kotak', 1);
    
    DECLARE @idVrn6 INT = SCOPE_IDENTITY();
    INSERT INTO dbo.HARGA_PRODUK (Id_Varian, Harga_Jual, Tanggal_Dibuat)
    VALUES (@idVrn6, 32000, CAST(GETDATE() AS DATE));
    
    INSERT INTO dbo.PERSEDIAAN (Id_Gudang, Id_Varian, Jumlah_Stok, Stok_Tersedia, Stok_Minimum, Stok_Maksimal)
    VALUES (1, @idVrn6, 25, 25, 5, 50);
END
GO
