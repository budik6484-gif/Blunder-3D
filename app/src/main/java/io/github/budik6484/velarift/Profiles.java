package io.github.budik6484.velarift;
final class Profiles {
    static final String[] NAME = {"Seimbang", "Laju", "Boost", "Super Boost"};
    static final String[] DESC = {
        "Panel ringan · notifikasi biasa",
        "Panel ringkas · notifikasi biasa",
        "Mode fokus · izinkan notifikasi prioritas",
        "Jangan Ganggu · layar minim gangguan"
    };
    static boolean valid(int index) { return index >= 0 && index < NAME.length; }
    static int sanitize(int index) { return valid(index) ? index : 0; }
    static int compare(String left, String right) {
        if (!left.matches("[0-9]{1,8}\\.[0-9]{1,8}\\.[0-9]{1,8}") || !right.matches("[0-9]{1,8}\\.[0-9]{1,8}\\.[0-9]{1,8}")) throw new IllegalArgumentException();
        String[] a=left.split("\\."), b=right.split("\\.");
        for(int i=0;i<3;i++){ int d=Integer.compare(Integer.parseInt(a[i]),Integer.parseInt(b[i])); if(d!=0)return d; }
        return 0;
    }
}
