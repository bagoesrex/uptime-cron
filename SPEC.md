# Spec: Supabase Database Keep-Alive

## Objective

Menyediakan repository GitHub Actions reusable yang menjaga satu Supabase Free
project tetap menerima aktivitas database berkala. Pengguna memilih project
melalui satu GitHub Secret tanpa mengubah source code.

Repository dirancang aman untuk dipublikasikan. Tidak ada connection string,
password, project reference, atau credential pengguna yang disimpan di Git.

## Scope

- Mendukung satu Supabase project per repository.
- Menjalankan satu query PostgreSQL read-only pada setiap eksekusi.
- Mendukung schedule tiga hari sekali dan trigger manual.
- Menyediakan CI, test, dan dokumentasi onboarding untuk pengguna lain.
- Dukungan banyak project dalam satu repository berada di luar scope versi ini.

## Tech Stack

- GitHub Actions untuk schedule, eksekusi manual, dan CI.
- Bun 1.4.0 sebagai runtime, package manager, dan test runner.
- `Bun.SQL` sebagai driver PostgreSQL bawaan tanpa dependency npm.

## Commands

- Install verification: `bun install --frozen-lockfile`
- Test: `bun test`
- Run: `bun run start`

## Project Structure

```text
.github/workflows/ci.yml          # Test pada push dan pull request
.github/workflows/keep-alive.yml  # Schedule tiga hari sekali dan trigger manual
src/config.ts                     # Validasi connection string tanpa I/O
src/keep-alive.ts                 # Query read-only dan lifecycle koneksi
test/config.test.ts               # Test validasi konfigurasi
test/keep-alive.test.ts           # Test query orchestration dan cleanup
test/workflows.test.ts            # Test kontrak workflow YAML
README.md                         # Panduan lengkap untuk pengguna
SPEC.md                           # Kontrak teknis project
```

Folder `tasks/` hanya untuk perencanaan lokal dan tidak di-track oleh Git.

## Configuration Contract

Repository menggunakan satu GitHub Actions repository secret:
`SUPABASE_DATABASE_URL`.

Nilainya adalah PostgreSQL connection string untuk project pengguna. Supavisor
Transaction pooler port `6543` direkomendasikan untuk GitHub-hosted runner
karena merupakan workload singkat dan tidak bergantung pada konektivitas IPv6.

Validator menerima:

- protocol `postgres://` atau `postgresql://`;
- host direct `db.<project-ref>.supabase.co`;
- host Supavisor `*.pooler.supabase.com`;
- port kosong, `5432`, atau `6543`;
- username, password, dan database path yang tidak kosong.

Validator menolak host non-Supabase, query parameter, dan fragment.

## Runtime Behavior

1. Baca dan validasi `SUPABASE_DATABASE_URL`.
2. Buat satu Bun SQL client dengan TLS, pool maksimum satu koneksi, dan timeout.
3. Jalankan `SELECT 1 AS alive`.
4. Tutup koneksi pada kondisi sukses maupun gagal.
5. Tampilkan timestamp sukses atau error generik yang tidak memuat credential.

## Testing Strategy

- Gunakan `bun:test`; unit test tidak mengakses Supabase asli.
- Test validasi protocol, host, credential, database path, port, dan TLS override.
- Test satu ping, cleanup koneksi, dan sanitasi error.
- Parse workflow dengan `Bun.YAML` dan periksa schedule, permission, secret, serta
  full commit SHA untuk external actions.
- Integrasi riil dilakukan pengguna melalui `workflow_dispatch` setelah secret
  dipasang.

## Security / Threat Model

- Trust boundary: GitHub Secret, connection string, dan response PostgreSQL.
- Asset utama: password database dan data Supabase pengguna.
- Gunakan GitHub Secrets; jangan mencetak atau commit connection string.
- Batasi host ke infrastruktur Supabase dan paksa TLS.
- Gunakan query konstan tanpa interpolasi input.
- Batasi koneksi, timeout job, dan permission `GITHUB_TOKEN` ke `contents: read`.
- Pin external GitHub Actions ke full commit SHA.
- Sanitasi seluruh error yang dapat berasal dari driver atau database.

## Boundaries

- Always: validasi konfigurasi, TLS, cleanup koneksi, test sebelum commit,
  dokumentasi pengguna, dan Conventional Commits berbahasa Inggris.
- Ask first: dukungan banyak project, host non-Supabase, query yang dapat
  dikonfigurasi, mutasi database, atau mekanisme self-commit.
- Never: commit credential, mencetak connection string, menonaktifkan test gagal,
  atau menggunakan query dari input pengguna.

## Success Criteria

- Pengguna baru dapat melakukan setup hanya dengan mengikuti README.
- Project Supabase dipilih sepenuhnya melalui GitHub Secret.
- Workflow berjalan tiga hari sekali pada menit non-bulat dan dapat dipicu manual.
- Setiap run menjalankan tepat satu `SELECT 1`.
- Koneksi selalu ditutup dan error tidak membocorkan credential.
- Configuration dan workflow contract dilindungi oleh automated tests.
- Seluruh test lulus dengan `bun test`.
- Tidak ada konten project-specific pada source, workflow, spec, atau README.

## Known Limitations

- Satu repository hanya mengelola satu Supabase project.
- Keep-alive menghasilkan aktivitas tetapi tidak menjamin project tidak dipause.
- GitHub dapat menonaktifkan schedule repository public setelah 60 hari tanpa
  aktivitas repository.
- Project yang sudah paused harus di-resume melalui Supabase Dashboard.

## Official References

- Supabase project pausing:
  https://supabase.com/docs/guides/platform/free-project-pausing
- Supabase PostgreSQL connection methods:
  https://supabase.com/docs/guides/database/connecting-to-postgres
- Bun SQL:
  https://bun.sh/docs/runtime/sql
- GitHub Actions scheduled events:
  https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule
- GitHub workflow auto-disable:
  https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows
