package id.rakit.studio;
import java.io.*;
import java.security.*;
import java.security.cert.X509Certificate;
import java.nio.file.*;
public class TestBuilder {
 public static void main(String[] args) throws Exception {
    KeyStore keys=KeyStore.getInstance("PKCS12");
    char[] pass="android".toCharArray();
    try(InputStream in=new FileInputStream(args[0])){ keys.load(in,pass); }
    for(String type:new String[]{"apk","aab"}){
        new Builder("id.fahri.contoh","Catatan Rakit","2.8.1",42).build(
            new FileInputStream("assets/"+type+".bin"),new File(args[1],"contoh."+type),type.equals("aab"),
            "<h1>Rakit berhasil</h1>".getBytes(),Files.readAllBytes(Paths.get(args[2])),
            (PrivateKey)keys.getKey("androiddebugkey",pass),(X509Certificate)keys.getCertificate("androiddebugkey"));
    }
 }
}
