# Supabase Uptime Cron

Repository GitHub Actions reusable untuk memberi aktivitas berkala pada satu
database Supabase Free. Workflow membuka satu koneksi TLS, menjalankan
`SELECT 1`, lalu langsung menutup koneksi.

## Cara kerja

- GitHub Actions menjalankan workflow tiga hari sekali pada `02:37 UTC`
  (`09:37 WIB`).
- Connection string dibaca dari GitHub Secret, bukan dari source code.
- URL diperiksa agar hanya mengarah ke host PostgreSQL milik Supabase.
- Bun membuka maksimal satu koneksi TLS dan menjalankan satu query read-only.
- Error database disanitasi agar username, password, dan URL tidak masuk ke log.
- Workflow juga dapat dijalankan manual dari tab **Actions**.

Versi saat ini mendukung satu Supabase project per repository.

## Quick start

### 1. Gunakan repository ini

Fork atau clone repository ini ke akun GitHub Anda. Repository boleh public
karena credential akan disimpan melalui GitHub Actions Secrets.

```bash
git clone https://github.com/bagoesrex/uptime-cron.git
cd uptime-cron
bun test
```

Anda tidak perlu mengubah source code untuk memilih project Supabase.

### 2. Ambil connection string Supabase

1. Buka project Anda di Supabase Dashboard.
2. Klik **Connect**.
3. Pilih **Transaction pooler**.
4. Salin connection string PostgreSQL.
5. Ganti placeholder password dengan password database Anda.

Gunakan Supavisor transaction pooler pada port `6543` untuk GitHub-hosted
runner. Direct endpoint `db.<project-ref>.supabase.co:5432` menggunakan IPv6
pada Free plan dan dapat gagal pada environment yang tidak mendukung IPv6.

Contoh format—bukan credential asli:

```text
postgresql://postgres.PROJECT_REF:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres
```

Jika password mengandung karakter khusus seperti `@`, `:`, `/`, atau `#`,
gunakan nilai yang sudah di-URL-encode pada connection string.

### 3. Tambahkan GitHub Secret

Di repository GitHub Anda:

1. Buka **Settings → Secrets and variables → Actions**.
2. Pilih **New repository secret**.
3. Isi nama secret dengan `SUPABASE_DATABASE_URL`.
4. Isi nilainya dengan transaction pooler connection string.
5. Simpan secret.

Jangan menaruh connection string asli di README, issue, source code, file
`.env` yang di-track, atau commit history.

### 4. Jalankan verifikasi pertama

1. Buka tab **Actions**.
2. Pilih **Keep Supabase Database Active**.
3. Klik **Run workflow**.
4. Pastikan job selesai dengan pesan:

```text
Database keep-alive succeeded at <timestamp>
```

Jika project sudah terlanjur dijeda, resume project dari Supabase Dashboard
terlebih dahulu, lalu jalankan workflow kembali.

## Konfigurasi jadwal

Jadwal berada di [`.github/workflows/keep-alive.yml`](.github/workflows/keep-alive.yml):

```yaml
on:
  schedule:
    - cron: "37 2 */3 * *"
```

Cron GitHub Actions menggunakan UTC. Jadwal tersebut berjalan pada tanggal
1, 4, 7, dan seterusnya setiap bulan. Saat pergantian bulan, interval dapat
lebih pendek dari tiga hari, tetapi tidak lebih panjang. Menit 37 dipilih untuk
mengurangi risiko antrean pada awal jam. Anda dapat mengubah cron tanpa
mengubah kode Bun.

## Commands

| Command | Kegunaan |
|---|---|
| `bun test` | Menjalankan seluruh unit test dan validasi workflow YAML |
| `bun run start` | Menjalankan satu keep-alive dengan secret dari environment |
| `bun install --frozen-lockfile` | Memverifikasi instalasi Bun project |

Untuk pengujian koneksi lokal, set `SUPABASE_DATABASE_URL` hanya pada
environment shell Anda, kemudian jalankan `bun run start`. Jangan commit
credential lokal.

## Struktur

```text
.github/workflows/ci.yml          # Test pada push dan pull request
.github/workflows/keep-alive.yml  # Schedule dan eksekusi manual
src/config.ts                     # Validasi connection string
src/keep-alive.ts                 # Query dan lifecycle koneksi
test/                             # Unit test dan kontrak workflow
```

Project memakai Bun 1.4.0 dan `Bun.SQL`, sehingga tidak memerlukan package
PostgreSQL tambahan.

## Troubleshooting

### `Invalid database configuration`

Periksa bahwa:

- secret bernama tepat `SUPABASE_DATABASE_URL`;
- protocol adalah `postgres://` atau `postgresql://`;
- URL memiliki username, password, dan nama database;
- hostname berakhiran `.supabase.co` atau `.pooler.supabase.com`;
- port menggunakan `5432` atau `6543`;
- URL tidak memiliki query parameter atau fragment.

### `Database keep-alive failed`

- Pastikan password masih valid.
- Pastikan project tidak sedang paused.
- Gunakan Transaction pooler jika direct connection gagal karena IPv6.
- Jalankan ulang workflow secara manual setelah memperbaiki secret.

Pesan error sengaja tidak menampilkan detail koneksi untuk mencegah kebocoran
credential.

## Batas repository public

GitHub dapat menonaktifkan scheduled workflow pada repository public setelah 60
hari tanpa aktivitas repository. Jika itu terjadi, buka tab **Actions**, pilih
workflow, lalu aktifkan kembali. Repository ini sengaja tidak membuat commit
otomatis hanya untuk menghasilkan aktivitas.

Sebelum commit, jalankan `bun test` dan pastikan tidak ada credential pada diff.

## Referensi

- [Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Supabase database connections](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Bun SQL](https://bun.sh/docs/runtime/sql)
- [GitHub scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
- [GitHub workflow auto-disable](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)
