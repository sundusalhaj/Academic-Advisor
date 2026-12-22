<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('career_path', function (Blueprint $table) {
            $table->increments('career_path_id');
            $table->string('path_name', 100)->unique();
            $table->text('description');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('career_path');
    }
};
