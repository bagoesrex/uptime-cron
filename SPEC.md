# Spec: The Regret Wall Database Keep-Alive

## Objective

Menjaga database Supabase Free milik project `the-regret-wall` tetap menerima
aktivitas database pengguna melalui satu query PostgreSQL ringan per hari dari
GitHub Actions. Repository ini publik, tetapi seluruh connection string tetap
disimpan sebagai GitHub Actions repository secret.

Versi awal hanya mendukung satu database. Dukungan multi-database ditunda sampai
implementasi tunggal terbukti stabil.

## Tech Stack

- GitHub Actions untuk jadwal harian dan eksekusi manual.
- Bun 1.4.0 sebagai runtime, package manager, dan test runner.
- `Bun.SQL`, driver PostgreSQL bawaan Bun; tidak ada dependency npm.

## Commands

- Install: `bun install --frozen-lockfile`
- Test: `bun test`
- Run: `bun run start`

## Project Structure

```text
.github/workflows/ci.yml          # Test pada push dan pull request
.github/workflows/keep-alive.yml  # Jadwal harian dan trigger manual
src/config.ts                     # Validasi connection string tanpa koneksi
src/keep-alive.ts                 # Menjalankan SELECT 1 dan menutup koneksi
test/config.test.ts               # Test validasi konfigurasi
test/keep-alive.test.ts           # Test alur query dengan fake database client
test/workflows.test.ts            # Test kontrak dan syntax workflow YAML
tasks/plan.md                     # Rencana implementasi
tasks/todo.md                     # Checklist pekerjaan
README.md                         # Setup dan operasi
SPEC.md                           # Spesifikasi ini
```

## Configuration Contract

Satu GitHub Actions repository secret bernama `SUPABASE_DATABASE_URL` berisi
connection string PostgreSQL yang sudah dirotasi. Credential tidak boleh muncul
di source, contoh konfigurasi, test fixture, log, maupun commit history.

Untuk GitHub-hosted runner, gunakan connection string Supavisor dari tombol
**Connect** di Supabase Dashboard. Transaction pooler pada port `6543` cocok untuk
job singkat; direct host `db.<project-ref>.supabase.co:5432` bergantung pada IPv6
dan dapat gagal pada environment tanpa IPv6.

## Code Style

TypeScript ESM, fungsi kecil, dependency injection di boundary database, dan
pesan error generik yang tidak menyertakan connection string.

```ts
const result = await runKeepAlive(databaseClient);
console.log(`Database keep-alive succeeded at ${result.checkedAt}`);
```

Semua commit menggunakan Conventional Commits berbahasa Inggris, misalnya
`test: define database URL validation` dan `feat: add scheduled database ping`.

## Testing Strategy

- Gunakan `bun:test`; tidak ada koneksi ke Supabase asli selama unit test.
- Test protocol, credential, hostname Supabase, database name, masking error,
  eksekusi satu query, dan penutupan client pada kondisi sukses maupun gagal.
- Mock hanya boundary SQL client.
- `workflow_dispatch` menjadi verification path integrasi setelah secret dipasang.

## Security / Threat Model

- Trust boundary: GitHub Secret, connection string, dan response PostgreSQL.
- Asset utama: password database dan data Supabase.
- Mitigasi: secret GitHub, TLS wajib, hanya host `*.supabase.co`, satu koneksi,
  timeout pendek, query konstan `SELECT 1`, error disanitasi, dan permission
  `GITHUB_TOKEN` minimum (`contents: read`).
- Tidak ada nilai secret atau URL asli yang dicatat ke log.
- Password yang pernah dibagikan harus dirotasi sebelum workflow dijalankan.

## Boundaries

- Always: test sebelum commit fitur, TLS, sanitasi error, pin versi runtime/action,
  dokumentasi setup, dan Conventional Commits berbahasa Inggris.
- Ask first: dukungan banyak database, endpoint non-Supabase, mutasi data,
  pembuatan role database baru, atau mekanisme self-commit.
- Never: commit credential asli, mencetak connection string, atau menggunakan
  password yang sudah terekspos.

## Success Criteria

- Workflow berjalan sekali sehari pada menit non-bulat dan dapat dipicu manual.
- Workflow menjalankan tepat satu `SELECT 1` terhadap database yang dikonfigurasi.
- Secret kosong atau connection string invalid gagal sebelum koneksi dibuat.
- Koneksi selalu ditutup pada hasil sukses maupun gagal.
- Error yang terlihat di log tidak memuat username, password, atau connection URL.
- Seluruh test lulus dengan `bun test`.
- README menjelaskan rotasi password, Supavisor, GitHub Secret, jadwal UTC,
  eksekusi manual, dan auto-disable repository publik setelah 60 hari pasif.

## Known Limitation

GitHub dapat menonaktifkan scheduled workflow di repository publik setelah 60
hari tanpa aktivitas repository. Versi awal tidak membuat commit otomatis hanya
untuk mengakali batas ini; pemilik perlu membuat aktivitas repository atau
mengaktifkan ulang workflow secara manual.

## Official References

- Supabase project pausing:
  https://supabase.com/docs/guides/platform/free-project-pausing
- Supabase PostgreSQL connection methods:
  https://supabase.com/docs/guides/database/connecting-to-postgres
- Bun SQL:
  https://bun.sh/docs/runtime/sql
- Bun in GitHub Actions:
  https://github.com/oven-sh/setup-bun
- GitHub Actions scheduled events:
  https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule
- GitHub workflow auto-disable:
  https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows
