<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE orders MODIFY COLUMN status ENUM(
                'pending',
                'ordered',
                'confirmed',
                'preparing',
                'ready_for_pickup',
                'out_for_delivery',
                'delivered',
                'cancelled'
            ) NOT NULL DEFAULT 'pending'");
            return;
        }

        if (DB::getDriverName() === 'sqlite') {
            $tableSql = DB::table('sqlite_master')
                ->where('type', 'table')
                ->where('name', 'orders')
                ->value('sql');

            if (! $tableSql || str_contains($tableSql, "'ordered'")) {
                return;
            }

            $indexes = DB::table('sqlite_master')
                ->where('type', 'index')
                ->where('tbl_name', 'orders')
                ->whereNotNull('sql')
                ->pluck('sql')
                ->all();

            // Replace CHECK list for status column to include 'ordered'
            $newTableSql = preg_replace(
                "/check\s*\(\s*[\"']status[\"']\s+in\s*\(([^)]+)\)\s*\)/i",
                'check ("status" in (\'pending\', \'ordered\', \'confirmed\', \'preparing\', \'ready_for_pickup\', \'out_for_delivery\', \'delivered\', \'cancelled\'))',
                $tableSql,
                1
            );

            // Rename target table in CREATE TABLE statement to orders_new_tmp
            $newTableSql = preg_replace(
                '/CREATE\s+TABLE\s+["`\[]?orders["`\]]?/i',
                'CREATE TABLE "orders_new_tmp"',
                $newTableSql,
                1
            );

            DB::statement('PRAGMA foreign_keys = OFF');
            try {
                DB::statement('DROP TABLE IF EXISTS "orders_new_tmp"');
                DB::statement($newTableSql);

                $columns = array_map(
                    fn ($col) => '"' . $col->name . '"',
                    DB::select('PRAGMA table_info("orders")')
                );
                $colList = implode(', ', $columns);

                DB::statement("INSERT INTO \"orders_new_tmp\" ({$colList}) SELECT {$colList} FROM \"orders\"");
                DB::statement('DROP TABLE "orders"');
                DB::statement('ALTER TABLE "orders_new_tmp" RENAME TO "orders"');

                foreach ($indexes as $idxSql) {
                    DB::statement($idxSql);
                }
            } finally {
                DB::statement('PRAGMA foreign_keys = ON');
            }
        }
    }

    public function down(): void
    {
        // Reversible via resetting 'ordered' rows back to 'pending'
        DB::table('orders')->where('status', 'ordered')->update(['status' => 'pending']);
    }
};
