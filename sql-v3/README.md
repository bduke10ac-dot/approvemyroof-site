# sql-v3 (050200 wave19 security, guarded)

Root cause of chunk-2 `products.amount` 42703: 050200/sql-v2 contains
NO products insert (verified local + remote raw). The failing statement
was leftover editor content from the earlier tenant-tables series, which
created companies/products/projects/estimates live with different columns.

v3: chunks 2-6 column-guarded dynamic EXECUTE; missing table/column
skips that section with NOTICE, never aborts. No products/stripe seed.
Chunk 1 already applied; run chunk-0, then 2,3,4,5,6 in order, clear
editor each time, stop on error, report NOTICEs + chunk-6 result sets.
