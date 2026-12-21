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
        Schema::create('course_prerequisite', function (Blueprint $table) {
            $table->unsignedInteger('course_id');
            $table->unsignedInteger('prerequisite_course_id');

            $table->primary(['course_id', 'prerequisite_course_id']);
            $table->foreign('course_id')->references('course_id')->on('course')->cascadeOnDelete();
            $table->foreign('prerequisite_course_id')->references('course_id')->on('course')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('course_prerequisite');
    }
};
