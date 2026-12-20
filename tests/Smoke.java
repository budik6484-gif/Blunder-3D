package id.rakit;
import java.io.*;
import java.nio.file.*;
import java.security.*;
import java.security.cert.X509Certificate;
class Smoke {
 public static void main(String[] args)throws Exception{
 KeyStore k=KeyStore.getInstance(new File("test.p12"),"test1234".toCharArray());
 for(String fmt:new String[]{"apk","aab"}){
 Pack.build(new FileInputStream("studio/src/main/assets/base."+fmt),new File("tmp.zip"),new File("output."+fmt),fmt.equals("aab"),"1234567890abcdef12345678","Uji Rakit","1.3",3,"<b>Test</b>".getBytes(),Files.readAllBytes(Paths.get("shell/src/main/res/drawable-nodpi/icon.png")),(PrivateKey)k.getKey("test","test1234".toCharArray()),(X509Certificate)k.getCertificate("test"));}
 }
}
