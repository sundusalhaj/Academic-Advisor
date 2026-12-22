<?php

namespace Database\Seeders;

use App\Models\Specialization;
use Illuminate\Database\Seeder;

class SpecializationSeeder extends Seeder
{
    public const NAMES = [
        'SE' => 'هندسة البرمجيات ونظم المعلومات',
        'AI' => 'الذكاء الصنعي',
        'NET' => 'الشبكات الحاسوبية',
    ];

    private const DESCRIPTIONS = [
        'SE' => 'تصميم الأنظمة البرمجية وتطويرها وإدارتها، وبناء نظم المعلومات وقواعد البيانات.',
        'AI' => 'تعلم الآلة ومعالجة اللغات الطبيعية والرؤية الحاسوبية والأنظمة الذكية.',
        'NET' => 'تصميم الشبكات الحاسوبية وإدارتها وأمنها، والأنظمة الموزعة.',
    ];

    public function run(): void
    {
        foreach (self::NAMES as $key => $name) {
            Specialization::updateOrCreate(
                ['specialization_name' => $name],
                ['description' => self::DESCRIPTIONS[$key]],
            );
        }
    }
}
