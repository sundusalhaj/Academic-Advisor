<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('study_plan', function (Blueprint $table) {
            $table->enum('term', ['regular', 'summer'])->default('regular')->after('target_semester');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('study_plan', function (Blueprint $table) {
            $table->dropColumn('term');
        });
    }
};
