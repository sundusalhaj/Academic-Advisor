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
        Schema::create('study_plan_course', function (Blueprint $table) {
            $table->unsignedInteger('plan_id');
            $table->unsignedInteger('course_id');

            $table->primary(['plan_id', 'course_id']);
            $table->foreign('plan_id')->references('plan_id')->on('study_plan')->cascadeOnDelete();
            $table->foreign('course_id')->references('course_id')->on('course')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('study_plan_course');
    }
};
