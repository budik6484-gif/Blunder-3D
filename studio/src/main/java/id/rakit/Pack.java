package id.rakit;
import java.util.*;
import java.util.zip.*;
import java.nio.*;
import java.io.*;
import java.security.*;
import java.security.cert.X509Certificate;
import com.android.apksig.ApkSigner;
public class Pack {
 static byte[] var(int v){
 ByteArrayOutputStream o=new ByteArrayOutputStream();
 while(v>=128){o.write((v&127)|128);v>>>=7;}o.write(v);return o.toByteArray();}
 static int replace(byte[] a,byte[] b,byte[] c){
 if(b.length!=c.length)throw new IllegalArgumentException("Panjang atribut");
 int hits=0;
 outer:for(int i=0;i<=a.length-b.length;i++){
 for(int j=0;j<b.length;j++)if(a[i+j]!=b[j])continue outer;
 System.arraycopy(c,0,a,i,c.length);hits++;i+=c.length-1;}return hits;}
 static void patch(byte[] a,String s,String t)throws Exception{
 int n=0;for(String enc:new String[]{"UTF-8","UTF-16LE"})n+=replace(a,s.getBytes(enc),t.getBytes(enc));
 if(n==0)throw new IOException("Template tidak cocok: "+s);}
 static byte[] le(int i){return ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putInt(i).array();}
 static class Counter extends FilterOutputStream {
 long count;
 Counter(OutputStream o){super(o);}
 public void write(int i)throws IOException{out.write(i);count++;}
 public void write(byte[] b,int o,int l)throws IOException{out.write(b,o,l);count+=l;}
 }
 static void entry(ZipOutputStream z,String name,byte[] raw)throws Exception{
 ZipEntry e=new ZipEntry(name);z.putNextEntry(e);z.write(raw);z.closeEntry();}
 static void build(InputStream input,File tmp,File out,boolean bundle,String id,String title,String version,int number,byte[] html,byte[] png,PrivateKey key,X509Certificate cert)throws Exception{
 if(!id.matches("[a-f0-9]{24}")||!title.matches("[ -~]{1,32}")||!version.matches("[0-9A-Za-z.-]{1,20}")||number<1||number>9999999)throw new IOException("Cek nama, versi dan kode versi");
 boolean icon=false;
 try(ZipInputStream in=new ZipInputStream(input);Counter counter=new Counter(new FileOutputStream(tmp));ZipOutputStream z=new ZipOutputStream(counter)){
 ZipEntry e;while((e=in.getNextEntry())!=null){
 String name=e.getName();if(e.isDirectory()||name.startsWith("META-INF/"))continue;
 ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buf=new byte[16384];int n;
 while((n=in.read(buf))!=-1)bytes.write(buf,0,n);byte[] a=bytes.toByteArray();
 if(name.endsWith("AndroidManifest.xml")){
 patch(a,"id.rakit.p000000000000000000000000","id.rakit.p"+id);
 patch(a,"L0000000000000000000000000000000",String.format("%-32s",title));
 patch(a,"V0000000000000000000",String.format("%-20s",version));
 int code=120000000+number;
 if(replace(a,bundle?var(123456789):le(123456789),bundle?var(code):le(code))==0)throw new IOException("Versi tidak ditemukan");
 if(bundle)replace(a,"123456789".getBytes(),Integer.toString(code).getBytes());
 }
 if(name.endsWith("/icon.png")){a=png;icon=true;}
 if(name.endsWith("resources.arsc")||name.endsWith("resources.pb")){
 for(String enc:new String[]{"UTF-8","UTF-16LE"})replace(a,"id.rakit.p000000000000000000000000".getBytes(enc),("id.rakit.p"+id).getBytes(enc));}
 if(name.equals("resources.arsc")){
 ZipEntry r=new ZipEntry(name);CRC32 crc=new CRC32();crc.update(a);r.setCrc(crc.getValue());r.setMethod(ZipEntry.STORED);r.setSize(a.length);r.setCompressedSize(a.length);
 int pad=(int)((4-(counter.count+30+name.length())%4)%4);
 if(pad!=0)r.setExtra(Arrays.copyOf(new byte[]{(byte)0xfe,(byte)0xca,(byte)pad,0,0,0,0},4+pad));
 z.putNextEntry(r);z.write(a);z.closeEntry();
 }else entry(z,name,a);
 }
 if(!icon)throw new IOException("Ikon tidak ditemukan");
 entry(z,(bundle?"base/":"")+"assets/index.html",html);
 }
 ApkSigner.SignerConfig signer=new ApkSigner.SignerConfig.Builder("RAKIT",key,Collections.singletonList(cert)).build();
 new ApkSigner.Builder(Collections.singletonList(signer)).setInputApk(tmp).setOutputApk(out).setMinSdkVersion(26).setV1SigningEnabled(bundle).setV2SigningEnabled(!bundle).setV3SigningEnabled(false).setV4SigningEnabled(false).build().sign();
 }
}
