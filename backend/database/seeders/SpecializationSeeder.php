<?php

namespace Database\Seeders;

use App\Models\Specialization;
use Illuminate\Database\Seeder;

class SpecializationSeeder extends Seeder
{
    /**
     * The three specializations of the Informatics Engineering faculty.
     */
    public function run(): void
    {
        $specializations = [
            'هندسة البرمجيات ونظم المعلومات' => 'تصميم الأنظمة البرمجية وتطويرها وإدارتها، وبناء نظم المعلومات وقواعد البيانات.',
            'الذكاء الصنعي' => 'تعلم الآلة ومعالجة اللغات الطبيعية والرؤية الحاسوبية والأنظمة الذكية.',
            'الشبكات الحاسوبية' => 'تصميم الشبكات الحاسوبية وإدارتها وأمنها، والأنظمة الموزعة.',
        ];

        foreach ($specializations as $name => $description) {
            Specialization::updateOrCreate(
                ['specialization_name' => $name],
                ['description' => $description],
            );
        }
    }
}
