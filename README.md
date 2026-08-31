# Supabase Uptime Cron

GitHub Actions sederhana untuk memberi aktivitas harian pada database Supabase
Free milik project **the-regret-wall**. Setiap eksekusi membuka satu koneksi TLS,
menjalankan `SELECT 1`, lalu langsung menutup koneksi.

> Keep-alive ini membantu menghasilkan aktivitas database, tetapi bukan jaminan
> SLA. Supabase tetap menentukan apakah aktivitas sebuah Free project mencukupi.

## Peringatan keamanan

Password database yang pernah dikirim melalui chat harus dianggap bocor.
**Rotasi password tersebut sebelum menjalankan workflow ini.** Jangan pernah
menambahkan connection string asli ke file repository, issue, commit, atau log.

## 1. Rotasi password dan ambil connection string

1. Buka Supabase Dashboard untuk project **the-regret-wall**.
2. Rotasi password melalui pengaturan database.
3. Klik **Connect**.
4. Salin **Transaction pooler** connection string.
5. Ganti placeholder password dengan password baru.

Gunakan Supavisor transaction pooler pada port `6543` untuk GitHub-hosted
runner. Direct endpoint `db.<project-ref>.supabase.co:5432` menggunakan IPv6
pada Free plan dan dapat gagal dari environment yang tidak mendukung IPv6.

Contoh bentuk URL—bukan credential asli:

```text
postgresql://postgres.PROJECT_REF:NEW_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres
```

## 2. Tambahkan GitHub Secret

Pada repository GitHub:

1. Buka **Settings → Secrets and variables → Actions**.
2. Pilih **New repository secret**.
3. Gunakan nama `SUPABASE_DATABASE_URL`.
4. Isi dengan transaction pooler connection string dari langkah sebelumnya.

Repository boleh publik karena nilai secret tidak disimpan di source. Tetap
batasi siapa yang mempunyai akses menulis dan mengelola Actions.

## 3. Uji secara manual

1. Buka tab **Actions**.
2. Pilih **Keep Supabase Database Active**.
3. Pilih **Run workflow**.
4. Pastikan job menampilkan pesan sukses tanpa menampilkan connection string.

Workflow otomatis berjalan setiap hari pada `02:37 UTC`, yaitu `09:37 WIB`.
Menit 37 dipilih untuk menghindari lonjakan antrean GitHub Actions pada awal jam.

## Pengembangan lokal

Runtime yang digunakan adalah Bun 1.4.0 tanpa dependency pihak ketiga.

```bash
bun test
```

Untuk menjalankan koneksi riil secara lokal, set
`SUPABASE_DATABASE_URL` hanya pada environment shell Anda, kemudian:

```bash
bun run start
```

Jangan membuat atau commit file `.env` yang berisi credential.

## Repository publik dan scheduled workflow

GitHub dapat menonaktifkan scheduled workflow pada repository publik setelah 60
hari tanpa aktivitas repository. Jika itu terjadi, buka tab **Actions**, pilih
workflow, lalu aktifkan kembali. Commit perubahan yang nyata juga akan menjaga
repository tetap aktif; project ini sengaja tidak membuat commit otomatis.

## Referensi

- [Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Supabase database connections](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Bun SQL](https://bun.sh/docs/runtime/sql)
- [GitHub scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
- [GitHub workflow auto-disable](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)
