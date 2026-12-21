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
        Schema::create('course_evaluation', function (Blueprint $table) {
            $table->increments('evaluation_id');
            $table->unsignedInteger('user_id');
            $table->unsignedInteger('course_id');
            $table->enum('difficulty', ['easy', 'medium', 'hard']);
            $table->boolean('recommended');
            $table->text('experience')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'course_id']);
            $table->foreign('user_id')->references('user_id')->on('student_profile')->cascadeOnDelete();
            $table->foreign('course_id')->references('course_id')->on('course')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('course_evaluation');
    }
};
