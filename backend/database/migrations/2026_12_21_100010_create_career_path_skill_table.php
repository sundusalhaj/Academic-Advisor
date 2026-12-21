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
        Schema::create('career_path_skill', function (Blueprint $table) {
            $table->unsignedInteger('career_path_id');
            $table->unsignedInteger('skill_id');
            $table->integer('step_order');

            $table->primary(['career_path_id', 'skill_id']);
            $table->foreign('career_path_id')->references('career_path_id')->on('career_path')->cascadeOnDelete();
            $table->foreign('skill_id')->references('skill_id')->on('skill')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('career_path_skill');
    }
};
